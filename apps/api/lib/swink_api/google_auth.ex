defmodule SwinkApi.GoogleAuth do
  @moduledoc """
  Minimal Google OAuth 2.0 client using Req (authorization URL, code exchange, userinfo).
  """

  @auth_url "https://accounts.google.com/o/oauth2/v2/auth"
  @token_url "https://oauth2.googleapis.com/token"
  @userinfo_url "https://www.googleapis.com/oauth2/v3/userinfo"

  def configured? do
    client_id() != "" and client_secret() != ""
  end

  def authorize_url(state) do
    params =
      URI.encode_query(%{
        client_id: client_id(),
        redirect_uri: redirect_uri(),
        response_type: "code",
        scope: "openid email profile",
        state: state,
        prompt: "select_account"
      })

    "#{@auth_url}?#{params}"
  end

  def exchange_and_fetch_user(code) when is_binary(code) do
    with {:ok, %Req.Response{status: 200, body: %{"access_token" => token}}} <-
           Req.post(@token_url,
             form: [
               code: code,
               client_id: client_id(),
               client_secret: client_secret(),
               redirect_uri: redirect_uri(),
               grant_type: "authorization_code"
             ]
           ),
         {:ok, %Req.Response{status: 200, body: %{"sub" => sub, "email" => email, "email_verified" => true} = info}} <-
           Req.get(@userinfo_url, auth: {:bearer, token}) do
      {:ok,
       %{
         "sub" => sub,
         "email" => String.downcase(email),
         "email_verified" => true,
         "name" => Map.get(info, "name", email)
       }}
    else
      err -> {:error, err}
    end
  end

  defp client_id, do: System.get_env("GOOGLE_CLIENT_ID") || ""
  defp client_secret, do: System.get_env("GOOGLE_CLIENT_SECRET") || ""

  defp redirect_uri do
    origin = System.get_env("PUBLIC_ORIGIN") || "https://swink.my.id"
    "#{String.trim_trailing(origin, "/")}/auth/google/callback"
  end
end
