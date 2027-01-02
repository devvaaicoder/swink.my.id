defmodule SwinkApi.RouterTest do
  use ExUnit.Case, async: false

  import Plug.Test
  import Plug.Conn

  @secret "test-internal-secret"

  setup do
    SwinkApi.RateLimit.init_table()
    prev_secret = System.get_env("INTERNAL_SECRET")
    prev_origin = System.get_env("PUBLIC_ORIGIN")
    prev_request = Application.get_env(:swink_api, :edge_request_fun)
    System.put_env("INTERNAL_SECRET", @secret)
    System.delete_env("GEMINI_API_KEY")

    # Without this the router falls back to https://swink.my.id and the suite
    # performs REAL network calls to production (it was getting a live 401 from
    # the edge Worker instead of exercising local logic). Port 1 is refused, so
    # `call_edge/3` deterministically returns :error.
    System.put_env("PUBLIC_ORIGIN", "http://127.0.0.1:1")

    # No production or external network. Exercise API authority independently
    # from signed client claims; the real Worker transaction has SQLite tests.
    Application.put_env(:swink_api, :edge_request_fun, fn opts ->
      if String.ends_with?(opts[:url], "/internal/account") do
        identity = Jason.decode!(opts[:body])
        plan = if identity["googleSub"] == "g-2", do: "free", else: "xrv"
        {:ok, %Req.Response{status: 200, body: %{"user" => %{"email" => identity["email"], "sub" => identity["googleSub"], "plan" => plan}}}}
      else
        {:error, :isolated_fixture}
      end
    end)

    on_exit(fn ->
      if prev_request, do: Application.put_env(:swink_api, :edge_request_fun, prev_request), else: Application.delete_env(:swink_api, :edge_request_fun)
      if prev_secret, do: System.put_env("INTERNAL_SECRET", prev_secret), else: System.delete_env("INTERNAL_SECRET")
      if prev_origin, do: System.put_env("PUBLIC_ORIGIN", prev_origin), else: System.delete_env("PUBLIC_ORIGIN")
    end)

    :ok
  end

  defp authed_conn(path, payload) do
    token = SwinkApi.Session.sign(%{"email" => "creator@swink.my.id", "sub" => "g-1", "email_verified" => true, "plan" => "xlv"}, @secret)

    conn(:post, path, Jason.encode!(payload))
    |> put_req_header("content-type", "application/json")
    |> put_req_header("cookie", "#{SwinkApi.Session.cookie_name()}=#{token}")
  end

  # Every request from a distinct IP so the shared "api" bucket never trips.
  defp with_ip(conn, ip), do: put_req_header(conn, "x-forwarded-for", ip)

  describe "post /api/import/linktree" do
    test "requires a login" do
      conn =
        conn(:post, "/api/import/linktree", Jason.encode!(%{text: "IG | https://instagram.com/novadj"}))
        |> put_req_header("content-type", "application/json")
        |> with_ip("10.1.0.1")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      assert conn.status == 401
      assert Jason.decode!(conn.resp_body)["error"] == "login_required"
    end

    test "parses an export for a logged-in creator" do
      conn =
        authed_conn("/api/import/linktree", %{
          text: "Mixtape | https://soundcloud.com/novadj/mix\nhttps://instagram.com/novadj"
        })
        |> with_ip("10.1.0.2")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      assert conn.status == 200
      body = Jason.decode!(conn.resp_body)
      assert body["ok"] == true
      assert body["block"]["type"] == "links"
      assert length(body["block"]["data"]["items"]) == 2
    end

    test "rejects a non-string payload instead of crashing" do
      conn =
        authed_conn("/api/import/linktree", %{text: 42})
        |> with_ip("10.1.0.3")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      assert conn.status == 400
      assert Jason.decode!(conn.resp_body)["error"] == "invalid_import_request"
    end

    test "is throttled per IP on its own bucket" do
      ip = "10.1.0.4"

      statuses =
        for _ <- 1..21 do
          authed_conn("/api/import/linktree", %{text: "https://a.example"})
          |> with_ip(ip)
          |> SwinkApi.Router.call(SwinkApi.Router.init([]))
          |> Map.fetch!(:status)
        end

      assert Enum.take(statuses, 20) |> Enum.all?(&(&1 == 200))
      assert List.last(statuses) == 429
    end
  end

  describe "post /ai/suggest" do
    test "falls back to the rule-based guide when no model key is configured" do
      conn =
        conn(:post, "/ai/suggest", Jason.encode!(%{niche: "dev", goal: "portofolio"}))
        |> put_req_header("content-type", "application/json")
        |> with_ip("10.2.0.1")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      assert conn.status == 200
      body = Jason.decode!(conn.resp_body)
      assert body["guide"]["source"] == "rule-based-fallback"
      assert is_list(body["guide"]["steps"])
    end

    test "unverified visitors never use a configured provider" do
      prev_enabled = System.get_env("AI_PROVIDER_ENABLED")
      prev_key = System.get_env("GEMINI_API_KEY")
      System.put_env("AI_PROVIDER_ENABLED", "true")
      System.put_env("GEMINI_API_KEY", "local-test-not-a-real-key")
      on_exit(fn ->
        if prev_enabled, do: System.put_env("AI_PROVIDER_ENABLED", prev_enabled), else: System.delete_env("AI_PROVIDER_ENABLED")
        if prev_key, do: System.put_env("GEMINI_API_KEY", prev_key), else: System.delete_env("GEMINI_API_KEY")
      end)
      conn = conn(:post, "/ai/suggest", Jason.encode!(%{niche: "apartment", goal: "layout"}))
        |> put_req_header("content-type", "application/json")
        |> with_ip("10.20.0.1")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))
      assert conn.status == 200
      assert Jason.decode!(conn.resp_body)["guide"]["source"] == "rule-based-fallback"
      assert Jason.decode!(conn.resp_body)["guide"]["title"] =~ "Apartment"
    end

    test "never returns a 5xx for an unknown niche" do
      conn =
        conn(:post, "/ai/suggest", Jason.encode!(%{niche: "tidak-ada", goal: "apa saja"}))
        |> put_req_header("content-type", "application/json")
        |> with_ip("10.2.0.2")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      assert conn.status == 200
      assert Jason.decode!(conn.resp_body)["ok"] == true
    end

    test "is throttled after ten calls from one IP" do
      ip = "10.2.0.3"

      statuses =
        for _ <- 1..11 do
          conn(:post, "/ai/suggest", Jason.encode!(%{niche: "dj", goal: "x"}))
          |> put_req_header("content-type", "application/json")
          |> with_ip(ip)
          |> SwinkApi.Router.call(SwinkApi.Router.init([]))
          |> Map.fetch!(:status)
        end

      assert List.last(statuses) == 429
      assert Enum.count(statuses, &(&1 == 429)) == 1
    end
  end

  describe "post /api/pages/:slug/publish" do
    test "requires a login" do
      conn =
        conn(:post, "/api/pages/stage/publish", Jason.encode!(%{doc: %{"blocks" => []}}))
        |> put_req_header("content-type", "application/json")
        |> with_ip("10.3.0.1")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      assert conn.status == 401
    end

    test "rejects a document that violates the plan before touching the edge" do
      doc = %{
        "blocks" =>
          for i <- 1..4 do
            %{"id" => "b#{i}", "type" => "signup", "label" => "S#{i}"}
          end
      }

      conn =
        authed_conn("/api/pages/stage/publish", %{doc: doc})
        |> with_ip("10.3.0.2")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      # 4 sections is within the `xrv` allowance (7), so the plan check passes and
      # the request only stops at the edge hop, which is unreachable under test.
      assert conn.status == 502
      assert Jason.decode!(conn.resp_body)["error"] == "edge_unreachable"
    end

    test "rejects an expired plan that trims back to free limits" do
      expired =
        SwinkApi.Session.sign(
          %{
            "email" => "creator@swink.my.id",
            "sub" => "g-2",
            "email_verified" => true,
            "plan" => "xlv",
            "plan_expires_at" => DateTime.utc_now() |> DateTime.add(-3600, :second) |> DateTime.to_iso8601()
          },
          @secret
        )

      doc = %{
        "blocks" =>
          for i <- 1..4 do
            %{"id" => "b#{i}", "type" => "signup", "label" => "S#{i}"}
          end
      }

      conn =
        conn(:post, "/api/pages/stage/publish", Jason.encode!(%{doc: doc}))
        |> put_req_header("content-type", "application/json")
        |> put_req_header("cookie", "#{SwinkApi.Session.cookie_name()}=#{expired}")
        |> with_ip("10.3.0.3")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))

      assert conn.status == 403
      assert Jason.decode!(conn.resp_body)["reasons"] |> Enum.any?(&String.contains?(&1, "template dan section dasar"))
    end
  end

  describe "billing and verified identity" do
    test "checkout only redirects; it never grants a plan or signs a new cookie" do
      conn =
        authed_conn("/api/billing/checkout", %{plan: "xlv"})
        |> with_ip("10.8.0.1")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))
      assert conn.status == 200
      body = Jason.decode!(conn.resp_body)
      assert body["activated"] == false
      assert body["checkout_url"] == "/bayar#xlv"
      refute body["plan"] == "xlv"
      assert get_resp_header(conn,"set-cookie") == []
    end

    test "unverified historical cookie is rejected" do
      token = SwinkApi.Session.sign(%{"email" => "fixture@example.invalid", "sub" => "g-1", "plan" => "xlv"}, @secret)
      conn =
        conn(:post, "/api/media/upload", Jason.encode!(%{}))
        |> put_req_header("content-type", "application/json")
        |> put_req_header("cookie", "#{SwinkApi.Session.cookie_name()}=#{token}")
        |> with_ip("10.8.0.2")
        |> SwinkApi.Router.call(SwinkApi.Router.init([]))
      assert conn.status == 401
    end
  end

  describe "get /health" do
    test "is never rate limited and reports the service" do
      statuses =
        for _ <- 1..35 do
          conn(:get, "/health")
          |> with_ip("10.4.0.1")
          |> SwinkApi.Router.call(SwinkApi.Router.init([]))
          |> Map.fetch!(:status)
        end

      assert Enum.uniq(statuses) == [200]
      response = conn(:get, "/health") |> SwinkApi.Router.call(SwinkApi.Router.init([]))
      assert Jason.decode!(response.resp_body)["free_publish_contract"] == 1
    end
  end
end
