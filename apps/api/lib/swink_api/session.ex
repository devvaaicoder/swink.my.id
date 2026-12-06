defmodule SwinkApi.Session do
  @moduledoc """
  Stateless HMAC-SHA256 signed session cookie (`swink_session`) so auth works
  across zero-downtime restarts without requiring an extra database.
  """

  @cookie_name "swink_session"
  @ttl_sec 60 * 60 * 24 * 14

  def cookie_name, do: @cookie_name

  @spec sign(map(), String.t()) :: String.t()
  def sign(claims, secret) when is_map(claims) and is_binary(secret) do
    payload =
      claims
      |> Map.put("exp", System.system_time(:second) + @ttl_sec)
      |> Jason.encode!()
      |> Base.url_encode64(padding: false)

    sig =
      :crypto.mac(:hmac, :sha256, secret, payload)
      |> Base.url_encode64(padding: false)

    "#{payload}.#{sig}"
  end

  @spec verify(String.t() | nil, String.t()) :: {:ok, map()} | :error
  def verify(token, secret) when is_binary(token) and is_binary(secret) and secret != "" do
    with [payload, sig] <- String.split(token, ".", parts: 2),
         expected =
           :crypto.mac(:hmac, :sha256, secret, payload) |> Base.url_encode64(padding: false),
         true <- Plug.Crypto.secure_compare(expected, sig),
         {:ok, raw} <- Base.url_decode64(payload, padding: false),
         {:ok, claims} <- Jason.decode(raw),
         exp when is_integer(exp) <- Map.get(claims, "exp"),
         true <- exp > System.system_time(:second) do
      {:ok, claims}
    else
      _ -> :error
    end
  end

  def verify(_, _), do: :error
end
