defmodule SwinkApi.Router do
  @moduledoc """
  HTTP API router for Swink (Elixir/BEAM + Bandit).
  Real-time endpoints: Google OAuth, R2 Media Upload, Zero-Touch Publish,
  Creator Dashboard, Fans CSV Export, Live DoH Custom Domain Verification,
  Explicit Sandbox/Live Billing, Gemini AI Guide, and Linktree Importer.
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
    length: 1_800_000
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
      free_publish_contract: 1,
      auth_ready: SwinkApi.GoogleAuth.configured?(),
      ai_key_ready: SwinkApi.AIGuide.provider_enabled?(),
      billing_mode: billing_mode(),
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

    if not is_binary(code) or not is_binary(state) or state == "" or state != expected_state or secret == "" do
      send_json(conn, 400, %{ok: false, error: "invalid_oauth_state"})
    else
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
          |> put_resp_header("location", "#{String.trim_trailing(origin, "/")}/dashboard?logged_in=1")
          |> send_resp(302, "")

        {:error, _} ->
          send_json(conn, 401, %{ok: false, error: "oauth_exchange_failed"})
      end
    end
  end

  get "/auth/me" do
    case current_user(conn) do
      {:ok, identity} ->
        case account_for(identity) do
          {:ok, user} -> send_json(conn, 200, %{authenticated: true, user: user, billing_mode: billing_mode()})
          {:error, status, body} -> send_json(conn, status, body)
        end
      :error -> send_json(conn, 200, %{authenticated: false, billing_mode: billing_mode()})
    end
  end

  post "/auth/logout" do
    conn
    |> delete_resp_cookie(SwinkApi.Session.cookie_name())
    |> send_json(200, %{ok: true})
  end

  # --- Real-Time R2 Media Upload ---
  post "/api/media/upload" do
    with {:ok, user} <- current_user(conn) do
      payload =
        Jason.encode!(%{
          email: user["email"],
          googleSub: user["sub"],
          slug: Map.get(conn.body_params, "slug", ""),
          kind: Map.get(conn.body_params, "kind", "avatar"),
          dataUrl: Map.get(conn.body_params, "dataUrl", "")
        })

      edge_request(conn, :post, "/internal/media/upload", payload)
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
    end
  end

  post "/api/media/remove" do
    with {:ok, user} <- current_user(conn) do
      payload = Jason.encode!(%{email: user["email"], googleSub: user["sub"], key: Map.get(conn.body_params, "key", "")})
      edge_request(conn, :post, "/internal/media/remove", payload)
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
    end
  end

  # --- Zero-Touch Auto-Publish & Delete ---
  post "/api/pages/:slug/publish" do
    with {:ok, user} <- current_user(conn),
         {:ok, clean_slug} <- SwinkApi.Domains.validate_slug(slug),
         doc when is_map(doc) <- Map.get(conn.body_params, "doc"),
         {:ok, account} <- account_for(user) do
      # D1 identity and effective plan are authoritative, not session claims.
      # The Worker re-checks the typed shared schema and atomically claims the
      # stage/media slot, including if the plan changes between calls.
      plan = SwinkApi.Plans.normalize(account["plan"])
      case SwinkApi.Plans.enforce_on_doc(doc, plan) do
        {:ok, clean_doc} ->
          payload = Jason.encode!(%{email: user["email"], googleSub: user["sub"], doc: clean_doc})
          edge_request(conn, :post, "/internal/pages/#{URI.encode(clean_slug)}/publish", payload)
        {:error, reasons} -> send_json(conn, 403, %{ok: false, error: "plan_limit_exceeded", reasons: reasons})
      end
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
      {:error, status, body} -> send_json(conn, status, body)
      {:error, reason} -> send_json(conn, 422, %{ok: false, error: reason})
      _ -> send_json(conn, 400, %{ok: false, error: "invalid_publish_request"})
    end
  end

  delete "/api/pages/:slug" do
    with {:ok, user} <- current_user(conn),
         {:ok, clean_slug} <- SwinkApi.Domains.validate_slug(slug) do
      qs = "?" <> URI.encode_query(%{email: user["email"], googleSub: user["sub"]})
      edge_request(conn, :delete, "/internal/pages/#{URI.encode(clean_slug)}#{qs}", qs)
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
      {:error, reason} -> send_json(conn, 422, %{ok: false, error: reason})
    end
  end

  # --- Real-Time Creator Dashboard & Fans CSV Export ---
  get "/api/dashboard" do
    with {:ok, user} <- current_user(conn) do
      qs = "?" <> URI.encode_query(%{email: user["email"], googleSub: user["sub"]})

      case call_edge(:get, "/internal/dashboard#{qs}", qs) do
        {:ok, 200, body} when is_map(body) ->
          send_json(conn, 200, Map.merge(body, %{"user" => Map.merge(user, Map.take(body, ["plan", "plan_expires_at", "role"])), "billing_mode" => billing_mode()}))

        {:ok, status, body} ->
          send_json(conn, status, body)

        :error ->
          send_json(conn, 502, %{ok: false, error: "edge_unreachable"})
      end
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
    end
  end

  get "/api/fans/:slug/export.csv" do
    with {:ok, user} <- current_user(conn),
         {:ok, clean_slug} <- SwinkApi.Domains.validate_slug(slug) do
      qs = "?" <> URI.encode_query(%{email: user["email"], googleSub: user["sub"]})

      case call_edge(:get, "/internal/fans/#{URI.encode(clean_slug)}#{qs}", qs) do
        {:ok, 200, %{"fans" => fans}} when is_list(fans) ->
          rows =
            ["contact,created_at"] ++
              Enum.map(fans, fn f ->
                c = String.replace(to_string(f["contact"] || ""), "\"", "\"\"")
                t = to_string(f["created_at"] || "")
                "\"#{c}\",\"#{t}\""
              end)

          conn
          |> put_resp_content_type("text/csv; charset=utf-8")
          |> put_resp_header("content-disposition", "attachment; filename=\"swink-#{clean_slug}-fans.csv\"")
          |> send_resp(200, Enum.join(rows, "\n"))

        {:ok, status, body} ->
          send_json(conn, status, body)

        :error ->
          send_json(conn, 502, %{ok: false, error: "edge_unreachable"})
      end
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
      {:error, reason} -> send_json(conn, 422, %{ok: false, error: reason})
    end
  end

  # --- Real-Time Custom Domain CNAME Verification (DoH) ---
  post "/api/domains/verify" do
    with {:ok, user} <- current_user(conn) do
      payload =
        Jason.encode!(%{
          email: user["email"],
          googleSub: user["sub"],
          slug: Map.get(conn.body_params, "slug", ""),
          hostname: Map.get(conn.body_params, "hostname", "")
        })

      edge_request(conn, :post, "/internal/domains/verify", payload)
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
    end
  end

  # --- QRIS manual checkout; neither a client plan nor sandbox can grant access ---
  post "/api/billing/checkout" do
    plan = Map.get(conn.body_params, "plan", "xrv")

    with {:ok, user} <- current_user(conn),
         true <- plan in ["xrv", "xlv"],
         {:ok, account} <- account_for(user),
         :not_developer <- if(account["role"] == "developer", do: :developer, else: :not_developer) do
      # Checkout only opens the existing QRIS proof form. Access changes
      # exclusively upon operator review of an actual verified transaction.
      if billing_mode() == "sandbox" do
        send_json(conn, 200, %{ok: true, mode: "sandbox", activated: false, checkout_url: "/bayar##{plan}"})
      else
        send_json(conn, 200, %{ok: true, mode: "live", activated: false, checkout_url: "/bayar##{plan}"})
      end
    else
      :developer -> send_json(conn, 409, %{ok: false, error: "developer_lifetime_plan"})
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
      {:error, status, body} -> send_json(conn, status, body)
      _ -> send_json(conn, 400, %{ok: false, error: "invalid_plan"})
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

    # The guide is public, but every call may hit a paid LLM provider, so it gets
    # its own small bucket on top of the global per-IP limiter.
    cond do
      throttled?(conn, "ai", 10) ->
        too_many_requests(conn)

      not is_binary(niche) or not is_binary(goal) ->
        send_json(conn, 400, %{ok: false, error: "invalid_ai_request"})

      true ->
        # `suggest_live/2` is total: the model chain always ends in the local
        # rule-based guide, so it only ever answers `{:ok, guide}` and there is no
        # error clause to write (an unreachable one made the compiler warn).
        niche = SwinkApi.AIGuide.normalize_niche(niche)
        # Public/free callers always get zero-cost guidance. Provider requests
        # require a verified session and an atomic daily reservation in D1.
        result =
          with true <- SwinkApi.AIGuide.provider_enabled?(),
               {:ok, identity} <- current_user(conn),
               payload <- Jason.encode!(%{email: identity["email"], googleSub: identity["sub"]}),
               {:ok, 200, %{"allowed" => true}} <- call_edge(:post, "/internal/ai/reserve", payload) do
            SwinkApi.AIGuide.suggest_live(niche, goal)
          else
            _ -> SwinkApi.AIGuide.local(niche)
          end
        {:ok, guide} = result
        send_json(conn, 200, %{ok: true, niche: niche, guide: guide})
    end
  end

  # --- Linktree Importer & Domain Check ---
  post "/api/import/linktree" do
    # Import drafts are creator-only; without the login check this endpoint was an
    # open CPU sink that anyone could hammer.
    with {:ok, identity} <- current_user(conn),
         {:ok, account} <- account_for(identity),
         true <- account["plan"] in ["xrv", "xlv"] do
      cond do
        throttled?(conn, "import", 20) ->
          too_many_requests(conn)

        true ->
          raw = Map.get(conn.body_params, "text", "")

          if is_binary(raw) do
            block = SwinkApi.LinktreeImporter.parse_lines(raw)
            send_json(conn, 200, %{ok: true, block: block})
          else
            send_json(conn, 400, %{ok: false, error: "invalid_import_request"})
          end
      end
    else
      :error -> send_json(conn, 401, %{ok: false, error: "login_required"})
      {:error, status, body} -> send_json(conn, status, body)
      false -> send_json(conn, 403, %{ok: false, error: "plan_required"})
    end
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

  defp billing_mode do
    origin = URI.parse(System.get_env("PUBLIC_ORIGIN") || "https://swink.my.id")
    if System.get_env("BILLING_MODE") == "sandbox" and origin.host in ["localhost", "127.0.0.1"] and System.get_env("MIX_ENV") != "prod",
      do: "sandbox",
      else: "live"
  end

  defp account_for(identity) do
    payload = Jason.encode!(%{email: identity["email"], googleSub: identity["sub"]})
    case call_edge(:post, "/internal/account", payload) do
      {:ok, 200, %{"user" => account}} when is_map(account) ->
        {:ok, Map.merge(Map.drop(identity, ["plan", "plan_expires_at", "role"]), account)}
      {:ok, 200, _} -> {:error, 502, %{ok: false, error: "invalid_account_response"}}
      {:ok, status, body} -> {:error, status, body}
      :error -> {:error, 502, %{ok: false, error: "edge_unreachable"}}
    end
  end

  defp call_edge(method, path, sign_body) do
    secret = System.get_env("INTERNAL_SECRET") || ""
    edge_origin = System.get_env("PUBLIC_ORIGIN") || "https://swink.my.id"
    url = "#{String.trim_trailing(edge_origin, "/")}#{path}"
    signed = String.upcase(Atom.to_string(method)) <> " " <> URI.parse(path).path <> "\n" <> sign_body
    headers = SwinkApi.EdgeClient.build_headers(secret, signed)

    opts =
      if method in [:get, :delete],
        do: [method: method, url: url, headers: headers, receive_timeout: 12_000],
        else: [method: method, url: url, headers: headers, body: sign_body, receive_timeout: 12_000]

    # Tests inject a local fixture for this HTTP seam; production never
    # consults user input for the request implementation.
    request_fun = Application.get_env(:swink_api, :edge_request_fun, &Req.request/1)
    case request_fun.(opts) do
      {:ok, %Req.Response{status: status, body: resp_body}} -> {:ok, status, resp_body}
      {:error, _} -> :error
    end
  end

  defp edge_request(conn, method, path, sign_body) do
    case call_edge(method, path, sign_body) do
      {:ok, status, body} -> send_json(conn, status, body)
      :error -> send_json(conn, 502, %{ok: false, error: "edge_unreachable"})
    end
  end

  defp current_user(conn) do
    token = Map.get(conn.req_cookies, SwinkApi.Session.cookie_name())
    secret = System.get_env("INTERNAL_SECRET") || ""
    with {:ok, user} <- SwinkApi.Session.verify(token, secret),
         true <- user["email_verified"] == true,
         email when is_binary(email) and email != "" <- user["email"],
         sub when is_binary(sub) and sub != "" <- user["sub"] do
      {:ok, Map.drop(user, ["plan", "plan_expires_at", "role"])}
    else
      _ -> :error
    end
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
      case SwinkApi.RateLimit.check(client_ip(conn), "api") do
        :ok -> conn
        :rate_limited -> too_many_requests(conn) |> halt()
      end
    end
  end

  defp client_ip(conn) do
    List.first(get_req_header(conn, "cf-connecting-ip")) ||
      List.first(get_req_header(conn, "x-forwarded-for")) ||
      to_string(:inet.ntoa(conn.remote_ip))
  end

  defp throttled?(conn, bucket, max_requests) do
    SwinkApi.RateLimit.check(client_ip(conn), bucket, max_requests) == :rate_limited
  end

  defp too_many_requests(conn) do
    send_json(conn, 429, %{ok: false, error: "rate_limited"})
  end

  defp cors(conn, _opts) do
    origin = List.first(get_req_header(conn, "origin")) || ""

    if MapSet.member?(@allowed_origins, origin) do
      conn
      |> put_resp_header("access-control-allow-origin", origin)
      |> put_resp_header("access-control-allow-credentials", "true")
      |> put_resp_header("access-control-allow-methods", "GET, POST, DELETE, OPTIONS")
      |> put_resp_header("access-control-allow-headers", "content-type")
      |> put_resp_header("vary", "origin")
    else
      conn
    end
  end

  defp send_json(conn, status, payload) when is_map(payload) do
    conn
    |> put_resp_content_type("application/json")
    |> put_resp_header("cache-control", "no-store")
    |> send_resp(status, Jason.encode!(payload))
  end

  defp send_json(conn, status, payload) when is_binary(payload) do
    conn
    |> put_resp_content_type("application/json")
    |> put_resp_header("cache-control", "no-store")
    |> send_resp(status, payload)
  end
end
