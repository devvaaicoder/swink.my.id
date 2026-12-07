defmodule SwinkApi.Application do
  @moduledoc false
  use Application

  @impl true
  def start(_type, _args) do
    SwinkApi.RateLimit.init_table()
    port = String.to_integer(System.get_env("PORT") || "4000")

    children = [
      {Bandit, plug: SwinkApi.Router, scheme: :http, port: port}
    ]

    opts = [strategy: :one_for_one, name: SwinkApi.Supervisor]
    Supervisor.start_link(children, opts)
  end
end
