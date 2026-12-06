defmodule SwinkApi.Router do
  @moduledoc """
  HTTP API router for Swink (Elixir/BEAM + Bandit).
  Handles health checks, AI Guide (`swink-ai.my.id`), Linktree import draft parsing,
  and domain route validation.
  """
  use Plug.Router

  plug :match
  plug Plug.Parsers, parsers: [:json], pass: ["application/json"], json_decoder: Jason
  plug :dispatch

  get "/health" do
    send_json(conn, 200, %{ok: true, service: "swink-api", domains: ["swink.my.id", "swink-ai.my.id", "swink-xrvlv.my.id"]})
  end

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
    {:ok, guide} = SwinkApi.AIGuide.fallback(niche)
    send_json(conn, 200, %{ok: true, niche: niche, guide: guide})
  end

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

  defp send_json(conn, status, payload) do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, Jason.encode!(payload))
  end
end
