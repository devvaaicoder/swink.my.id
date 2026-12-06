defmodule SwinkApi.EdgeClient do
  @moduledoc """
  HMAC-SHA256 signed client for the Edge Worker internal API.
  Phoenix never accesses D1 directly; all public-read writes go through this boundary.
  """

  @spec sign(String.t(), String.t(), String.t()) :: String.t()
  def sign(secret, timestamp, body)
      when is_binary(secret) and is_binary(timestamp) and is_binary(body) do
    :crypto.mac(:hmac, :sha256, secret, "#{timestamp}.#{body}")
    |> Base.encode16(case: :lower)
  end

  @spec build_headers(String.t(), String.t(), integer()) :: [{String.t(), String.t()}]
  def build_headers(secret, body, now_unix \\ System.system_time(:second)) do
    ts = Integer.to_string(now_unix)
    sig = sign(secret, ts, body)

    [
      {"content-type", "application/json"},
      {"x-swink-ts", ts},
      {"x-swink-sig", sig}
    ]
  end

  @spec publish_url(String.t(), String.t()) :: String.t()
  def publish_url(edge_origin, slug) do
    "#{String.trim_trailing(edge_origin, "/")}/internal/pages/#{URI.encode(slug)}/publish"
  end
end
