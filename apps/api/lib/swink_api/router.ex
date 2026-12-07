defmodule SwinkApi.Router do
  @moduledoc """
  HTTP API router for Swink (Elixir/BEAM + Bandit).
  Handles Google OAuth, zero-touch Edge publishing, Gemini AI Guide (`swink-ai.my.id`),
  Linktree importing, and domain validation.
  """
  use Plug.Router

  plug :security_headers
  plug :cors
  plug :rate_limit
  plug :fetch_cookies
  plug :fetch_query_params
  plug :match
  plug Plug.Parsers,
    parsers: [:json],
    pass: ["application/json"],
    json_decoder: Jason,
    length: 64_000
  plug :dispatch

  @allowed_origins MapSet.new([
                     "https://swink.my.id",
                     "https://swink-ai.my.id",
                     "https://swink-xrvlv.my.id",
                     "http://localhost:4173"
                   ])

  options _ do
    send_resp(conn, 204, "")
  end

  get "/health" do
    send_json(conn, 200, %{
      ok: true,
      service: "swink-api",
      auth_ready: SwinkApi.GoogleAuth.configured?(),
      ai_key_ready: (System.get_env("GEMINI_API_KEY") || "") != "",
      domains: ["swink.my.id", "swink-ai.my.id", "swink-xrvlv.my.id"]
    })
  end

  # --- Google OAuth 2.0 ---
  get "/auth/google" do
    if SwinkApi.GoogleAuth.configured?() do
      state = :crypto.strong_rand_bytes(16) |> Base.url_encode64(padding: false)

      conn
      |> put_resp_cookie("swink_oauth_state", state,
        http_only: true,
        secure: true,
        same_site: "Lax",
        max_age: 600
      )
      |> put_resp_header("location", SwinkApi.GoogleAuth.authorize_url(state))
      |> send_resp(302, "")
    else
      send_json(conn, 503, %{ok: false, error: "google_oauth_not_configured"})
    end
  end

  get "/auth/google/callback" do
    code = Map.get(conn.query_params, "code")
    state = Map.get(conn.query_params, "state")
    expected_state = Map.get(conn.req_cookies, "swink_oauth_state")
    secret = System.get_env("INTERNAL_SECRET") || ""

    cond do
      not is_binary(code) or state != expected_state or secret == "" ->
        send_json(conn, 400, %{ok: false, error: "invalid_oauth_state"})

      true ->
        case SwinkApi.GoogleAuth.exchange_and_fetch_user(code) do
          {:ok, claims} ->
            token = SwinkApi.Session.sign(claims, secret)
            origin = System.get_env("PUBLIC_ORIGIN") || "https://swink.my.id"

            conn
            |> delete_resp_cookie("swink_oauth_state")
            |> put_resp_cookie(SwinkApi.Session.cookie_name(), token,
              http_only: true,
              secure: true,
              same_site: "Lax",
              max_age: 60 * 60 * 24 * 14
            )
            |> put_resp_header("location", "#{String.trim_trailing(origin, "/")}/studio?logged_in=1")
            |> send_resp(302, "")

          {:error, _} ->
            send_json(conn, 401, %{ok: false, error: "oauth_exchange_failed"})
        end
    end
  end

  get "/auth/me" do
    case current_user(conn) do
      {:ok, user} -> send_json(conn, 200, %{authenticated: true, user: user})
      :error -> send_json(conn, 200, %{authenticated: false})
    end
  end

  post "/auth/logout" do
    conn
    |> delete_resp_cookie(SwinkApi.Session.cookie_name())
    |> send_json(200, %{ok: true})
  end

  # --- Zero-Touch Auto-Publish to Cloudflare Edge Worker ---
  post "/api/pages/:slug/publish" do
    secret = System.get_env("INTERNAL_SECRET") || ""
    edge_origin = System.get_env("PUBLIC_ORIGIN") || "https://swink.my.id"

    with {:ok, user} <- current_user(conn),
         {:ok, clean_slug} <- SwinkApi.Domains.validate_slug(slug),
         true <- secret != "",
         doc when is_map(doc) <- Map.get(conn.body_params, "doc") do
      plan = Map.get(user, "plan", "free")
      enforced = SwinkApi.Plans.enforce_on_doc(doc, plan)

      payload =
        Jason.encode!(%{
          email: user["email"],
          googleSub: user["sub"],
          plan: plan,
          doc: enforced
        })

      url = SwinkApi.EdgeClient.publish_url(edge_origin, clean_slug)
      headers = SwinkApi.EdgeClient.build_headers(secret, payload)

      case Req.post(url, body: payload, headers: headers, receive_timeout: 12_000) do
        {:ok, %Req.Response{status: status, body: resp_body}} when status in 200..299 ->
          send_json(conn, 200, resp_body)

        {:ok, %Req.Response{status: status, body: resp_body}} ->
          send_json(conn, status, %{ok: false, edge_error: resp_body})

        {:error, _} ->
          send_json(conn, 502, %{ok: false, error: "edge_unreachable"})
      end
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
      {:error, reason} -> send_json(conn, 422, %{ok: false, error: reason})
      _ -> send_json(conn, 400, %{ok: false, error: "invalid_publish_request"})
    end
  end

  # --- AI Guide (`swink-ai.my.id`) ---
  get "/ai" do
    send_json(conn, 200, %{
      ok: true,
      service: "swink-ai",
      model: SwinkApi.AIGuide.model_config().primary_model,
      fallback: SwinkApi.AIGuide.model_config().fallback_model
    })
  end

  post "/ai/suggest" do
    niche = Map.get(conn.body_params, "niche", "dj")
    goal = Map.get(conn.body_params, "goal", "susun panggung kreator")
    {:ok, guide} = SwinkApi.AIGuide.suggest_live(niche, goal)
    send_json(conn, 200, %{ok: true, niche: niche, guide: guide})
  end

  # --- Linktree Importer & Domain Check ---
  post "/api/import/linktree" do
    raw = Map.get(conn.body_params, "text", "")
    block = SwinkApi.LinktreeImporter.parse_lines(raw)
    send_json(conn, 200, %{ok: true, block: block})
  end

  get "/api/domains/check/:slug" do
    case SwinkApi.Domains.validate_slug(slug) do
      {:ok, clean} -> send_json(conn, 200, %{ok: true, routes: SwinkApi.Domains.hosted_routes(clean)})
      {:error, reason} -> send_json(conn, 422, %{ok: false, error: reason})
    end
  end

  match _ do
    send_json(conn, 404, %{error: "not_found"})
  end

  defp current_user(conn) do
    token = Map.get(conn.req_cookies, SwinkApi.Session.cookie_name())
    secret = System.get_env("INTERNAL_SECRET") || ""
    SwinkApi.Session.verify(token, secret)
  end

  defp security_headers(conn, _opts) do
    conn
    |> put_resp_header("x-content-type-options", "nosniff")
    |> put_resp_header("x-frame-options", "DENY")
    |> put_resp_header("referrer-policy", "strict-origin-when-cross-origin")
  end

  defp rate_limit(conn, _opts) do
    if conn.request_path == "/health" do
      conn
    else
      ip =
        List.first(get_req_header(conn, "cf-connecting-ip")) ||
          List.first(get_req_header(conn, "x-forwarded-for")) ||
          to_string(:inet.ntoa(conn.remote_ip))

      case SwinkApi.RateLimit.check(ip, "api") do
        :ok ->
          conn

        :rate_limited ->
          conn
          |> put_resp_content_type("application/json")
          |> send_resp(429, Jason.encode!(%{ok: false, error: "rate_limited"}))
          |> halt()
      end
    end
  end

  defp cors(conn, _opts) do
    origin = List.first(get_req_header(conn, "origin")) || ""

    if MapSet.member?(@allowed_origins, origin) do
      conn
      |> put_resp_header("access-control-allow-origin", origin)
      |> put_resp_header("access-control-allow-credentials", "true")
      |> put_resp_header("access-control-allow-methods", "GET, POST, OPTIONS")
      |> put_resp_header("access-control-allow-headers", "content-type")
      |> put_resp_header("vary", "origin")
    else
      conn
    end
  end

  defp send_json(conn, status, payload) when is_map(payload) do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, Jason.encode!(payload))
  end

  defp send_json(conn, status, payload) when is_binary(payload) do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, payload)
  end
end
