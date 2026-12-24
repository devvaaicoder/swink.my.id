defmodule SwinkApi.Plans do
  @moduledoc """
  Server-side plan entitlements mirroring `packages/blocks/src/plans.ts`.

  This module is a second enforcement layer in front of the edge Worker, which
  re-checks the same document against the plan stored in D1. Both layers must
  agree, so the rules here are deliberately identical to the TypeScript ones:

    * a section count over the limit is rejected (never silently truncated),
    * a custom cover requires the `custom_cover` entitlement and is keyed on
      `profile.coverAssetId` (the field the schema and renderer actually use),
    * an unknown or expired plan is treated as `free`.
  """

  @type plan :: :free | :xrv | :xlv

  @entitlements %{
    free: %{
      max_sections: 3,
      watermark: true,
      custom_cover: false,
      custom_background: false,
      custom_layout: false,
      custom_domain: false,
      custom_font_and_glass: false,
      zero_code_landing: :none,
      max_landing_elements: 0,
      max_stages_per_account: 1
    },
    xrv: %{
      max_sections: 7,
      watermark: false,
      custom_cover: true,
      custom_background: true,
      custom_layout: true,
      custom_domain: true,
      custom_font_and_glass: false,
      zero_code_landing: :half,
      max_landing_elements: 2,
      max_stages_per_account: 1
    },
    xlv: %{
      max_sections: 10,
      watermark: false,
      custom_cover: true,
      custom_background: true,
      custom_layout: true,
      custom_domain: true,
      custom_font_and_glass: true,
      zero_code_landing: :full,
      max_landing_elements: 5,
      max_stages_per_account: 5
    }
  }

  @doc "Normalises any value to a known tier; anything unknown becomes `:free`."
  @spec normalize(term()) :: plan()
  def normalize(p) when p in [:free, :xrv, :xlv], do: p
  def normalize("xrv"), do: :xrv
  def normalize("xlv"), do: :xlv
  def normalize(_), do: :free

  @doc """
  Effective plan for a raw plan + expiry pair. A paid plan only applies while
  `expires_at` is in the future; `nil`/`""` keeps the grant (manual or
  lifetime), and an unparseable timestamp is treated as expired.
  """
  @spec effective(term(), term()) :: plan()
  def effective(raw_plan, expires_at \\ nil) do
    plan = normalize(raw_plan)

    if plan == :free or not expired?(expires_at), do: plan, else: :free
  end

  @spec effective_from_user(map()) :: plan()
  def effective_from_user(user) when is_map(user) do
    effective(field(user, "plan"), field(user, "plan_expires_at"))
  end

  # Session maps arrive JSON-decoded (string keys), but internal callers build
  # them with atoms. Reading only one flavour silently downgraded every paid
  # account to `free`, so both are accepted here.
  defp field(map, key) do
    case Map.fetch(map, key) do
      {:ok, value} ->
        value

      :error ->
        case existing_atom(key) do
          nil -> nil
          atom -> Map.get(map, atom)
        end
    end
  end

  defp existing_atom(key) do
    String.to_existing_atom(key)
  rescue
    ArgumentError -> nil
  end

  defp expired?(nil), do: false
  defp expired?(""), do: false

  defp expired?(value) when is_binary(value) do
    case DateTime.from_iso8601(value) do
      {:ok, dt, _offset} -> DateTime.compare(dt, DateTime.utc_now()) != :gt
      {:error, _} -> true
    end
  end

  defp expired?(_), do: true

  @spec get(plan() | String.t()) :: map()
  def get(plan), do: Map.fetch!(@entitlements, normalize(plan))

  @doc """
  Validates a document against the plan without mutating it.

  Returns `{:ok, doc}` when the document fits the entitlement, or
  `{:error, reasons}` when it does not. It deliberately does not truncate:
  silently dropping sections made this layer and the edge layer disagree about
  what actually gets published.
  """
  @spec enforce_on_doc(map(), plan() | String.t()) ::
          {:ok, map()} | {:error, [String.t()]}
  def enforce_on_doc(doc, plan) when is_map(doc) do
    plan = normalize(plan)
    limits = get(plan)
    doc = normalize_doc(doc)
    blocks = Map.get(doc, "blocks", [])
    count = if is_list(blocks), do: length(blocks), else: 0

    []
    |> check(
      count > limits.max_sections,
      "Paket swink.#{plan} maksimal #{limits.max_sections} section (dokumen berisi #{count})."
    )
    |> check(
      not limits.custom_cover and cover_present?(doc),
      "Sampul atas membutuhkan paket minimal swink.xrv."
    )
    |> case do
      [] -> {:ok, doc}
      reasons -> {:error, reasons}
    end
  end

  def enforce_on_doc(_doc, _plan), do: {:error, ["Dokumen halaman tidak valid."]}

  defp check(reasons, true, reason), do: reasons ++ [reason]
  defp check(reasons, _false, _reason), do: reasons

  defp cover_present?(%{"profile" => profile}) when is_map(profile) do
    Map.get(profile, "coverAssetId") not in [nil, ""]
  end

  defp cover_present?(_), do: false

  # Deep-copies the document with string keys so validation never depends on how
  # the caller built the map. The old version only rewrote top-level keys and
  # bailed out entirely when `blocks` was already a string key, which left
  # `profile.coverAssetId` invisible and let a paid-only cover through on `free`.
  # The caller's document is never mutated.
  defp normalize_doc(doc), do: normalize_keys(doc)

  defp normalize_keys(%{__struct__: _} = struct), do: struct

  defp normalize_keys(value) when is_map(value) do
    Map.new(value, fn {k, v} -> {key_to_string(k), normalize_keys(v)} end)
  end

  defp normalize_keys(value) when is_list(value), do: Enum.map(value, &normalize_keys/1)
  defp normalize_keys(value), do: value

  defp key_to_string(key) when is_atom(key), do: Atom.to_string(key)
  defp key_to_string(key), do: key
end
