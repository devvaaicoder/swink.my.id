defmodule SwinkApi.PlansTest do
  use ExUnit.Case, async: true

  alias SwinkApi.Plans

  @hour 3_600_000

  # Two different ways of building the same document: internal callers use atom
  # keys, the HTTP layer decodes JSON with string keys. `enforce_on_doc/2` must
  # behave identically for both.
  defp doc(block_count, profile \\ %{}) do
    %{
      "version" => 1,
      "niche" => "dj",
      "profile" => Map.merge(%{"name" => "DJ Nova"}, profile),
      "theme" => %{"preset" => "neon-night"},
      "blocks" =>
        for i <- 1..block_count//1 do
          %{"id" => "blk-#{i}", "type" => "signup", "label" => "Section #{i}", "channel" => "whatsapp"}
        end
    }
  end

  defp atomize(map) when is_map(map) do
    Map.new(map, fn {k, v} -> {String.to_atom(k), atomize(v)} end)
  end

  defp atomize(list) when is_list(list), do: Enum.map(list, &atomize/1)
  defp atomize(other), do: other

  defp iso(ms_from_now) do
    (DateTime.utc_now() |> DateTime.add(ms_from_now, :millisecond)) |> DateTime.to_iso8601()
  end

  defp user(plan, expires_at \\ nil) do
    %{"id" => 1, "email" => "creator@swink.my.id", "plan" => plan, "plan_expires_at" => expires_at}
  end

  describe "normalize/1" do
    test "accepts the three known tiers as atoms and strings" do
      for plan <- [:free, :xrv, :xlv] do
        assert Plans.normalize(plan) == plan
        assert Plans.normalize(Atom.to_string(plan)) == plan
      end
    end

    test "fails closed on anything else" do
      for junk <- ["free", "XRV", "Xlv", "pro", "", nil, 0, 42, %{}, ["xrv"]] do
        assert Plans.normalize(junk) == :free, "#{inspect(junk)} must fall back to :free"
      end
    end
  end

  describe "effective/2" do
    test "free is always free, whatever the expiry says" do
      assert Plans.effective("free", iso(86_400_000)) == :free
      assert Plans.effective("free", nil) == :free
    end

    test "a paid plan is honoured while the expiry is in the future" do
      assert Plans.effective("xrv", iso(24 * @hour)) == :xrv
      assert Plans.effective("xlv", iso(24 * @hour)) == :xlv
    end

    test "an expired paid plan loses its entitlements" do
      assert Plans.effective("xrv", iso(-@hour)) == :free
      assert Plans.effective("xlv", iso(-@hour)) == :free
    end

    test "an absent or blank expiry keeps a manually granted plan" do
      assert Plans.effective("xlv", nil) == :xlv
      assert Plans.effective("xrv", "") == :xrv
      assert Plans.effective("xrv") == :xrv
    end

    test "a corrupt timestamp fails closed" do
      assert Plans.effective("xrv", "bukan-tanggal") == :free
      assert Plans.effective("xlv", 1_700_000_000) == :free
    end
  end

  describe "effective_from_user/1" do
    test "reads plan and expiry off the session/user map" do
      assert Plans.effective_from_user(user("xrv", iso(24 * @hour))) == :xrv
      assert Plans.effective_from_user(user("xlv", iso(-@hour))) == :free
      assert Plans.effective_from_user(user("xlv")) == :xlv
    end

    test "tolerates a user map without the expiry column" do
      assert Plans.effective_from_user(%{"plan" => "xrv"}) == :xrv
      assert Plans.effective_from_user(%{"plan" => "free"}) == :free
    end

    test "never grants a paid tier from an unknown or missing plan" do
      assert Plans.effective_from_user(%{"plan" => "pro"}) == :free
      assert Plans.effective_from_user(%{}) == :free
    end
  end

  describe "get/1" do
    test "returns the entitlement map for a tier" do
      assert Plans.get(:free).max_sections == 3
      assert Plans.get(:xrv).max_sections == 7
      assert Plans.get(:xlv).max_sections == 10

      assert Plans.get("xrv").custom_cover == true
      assert Plans.get(:free).custom_cover == false
      assert Plans.get(:free).watermark == true
      assert Plans.get(:xlv).custom_font_and_glass == true
    end

    test "unknown tiers resolve to free entitlements" do
      assert Plans.get("pro") == Plans.get(:free)
    end
  end

  describe "enforce_on_doc/2" do
    test "accepts documents inside the section limit" do
      assert {:error, _} = Plans.enforce_on_doc(doc(3), :free)
      assert {:ok, _} = Plans.enforce_on_doc(doc(7), :xrv)
      assert {:ok, _} = Plans.enforce_on_doc(doc(10), :xlv)
    end

    test "Free can publish one basic three-screen stage, not premium content" do
      free = %{"theme" => %{"template" => "free-grid", "surface" => "abstract", "layout" => "full"},
        "profile" => %{"name" => "Creator"},
        "blocks" => [%{"type" => "links", "items" => []}, %{"type" => "section", "design" => "cards", "items" => [%{"title" => "One"}]}, %{"type" => "section", "design" => "bento", "items" => [%{"title" => "Two"}]}]}
      assert {:ok, ^free} = Plans.enforce_on_doc(free, :free)
      assert Plans.get(:free).max_stages_per_account == 1
      assert {:error, _} = Plans.enforce_on_doc(put_in(free, ["theme", "template"], "xlv-atelier"), :free)
      assert {:error, _} = Plans.enforce_on_doc(put_in(free, ["theme", "font"], "mono"), :free)
    end

    test "rejects an over-limit document instead of truncating it" do
      assert {:error, reasons} = Plans.enforce_on_doc(doc(4), :free)
      assert Enum.any?(reasons, &String.contains?(&1, "maksimal 3 section"))

      assert {:error, _} = Plans.enforce_on_doc(doc(8), :xrv)
      assert {:error, _} = Plans.enforce_on_doc(doc(11), :xlv)
    end

    test "the rejected document comes back untouched" do
      original = doc(5)

      assert {:error, _} = Plans.enforce_on_doc(original, :free)
      assert length(original["blocks"]) == 5, "enforce_on_doc/2 must not mutate the caller's doc"
    end

    test "a cover requires the custom_cover entitlement" do
      assert {:error, reasons} = Plans.enforce_on_doc(doc(3, %{"coverAssetId" => "cov_1"}), :free)
      assert Enum.any?(reasons, &String.contains?(&1, "Sampul atas"))

      assert {:ok, _} = Plans.enforce_on_doc(doc(3, %{"coverAssetId" => "cov_1"}), :xrv)
      assert {:ok, _} = Plans.enforce_on_doc(doc(3, %{"coverAssetId" => "cov_1"}), :xlv)
    end

    test "an empty cover field does not count as a custom cover" do
      assert {:ok, _} = Plans.enforce_on_doc(doc(3, %{"coverAssetId" => ""}), :xrv)
      assert {:ok, _} = Plans.enforce_on_doc(doc(3, %{"coverAssetId" => nil}), :xrv)
    end

    test "reports every violation at once" do
      assert {:error, reasons} = Plans.enforce_on_doc(doc(4, %{"coverAssetId" => "cov_1"}), :free)
      assert Enum.any?(reasons, &String.contains?(&1, "template dan section dasar"))
      assert Enum.any?(reasons, &String.contains?(&1, "Maksimal foto"))
      assert length(reasons) >= 4
    end

    test "an expired plan is enforced as free" do
      plan = Plans.effective_from_user(user("xlv", iso(-@hour)))

      assert {:error, _} = Plans.enforce_on_doc(doc(10), plan)
      assert {:error, _} = Plans.enforce_on_doc(doc(3), plan)
    end

    test "atom-keyed documents behave like string-keyed ones" do
      assert {:ok, _} = Plans.enforce_on_doc(atomize(doc(3)), :xrv)

      assert {:error, _} =
               Plans.enforce_on_doc(atomize(doc(3, %{"coverAssetId" => "cov_1"})), :free)
    end

    test "rejects a document that is not a map" do
      assert {:error, ["Dokumen halaman tidak valid."]} = Plans.enforce_on_doc("bukan-doc", :free)
      assert {:error, _} = Plans.enforce_on_doc(nil, :xrv)
    end
  end
end
