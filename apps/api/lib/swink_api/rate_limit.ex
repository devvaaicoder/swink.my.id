defmodule SwinkApi.RateLimit do
  @moduledoc """
  Zero-dependency ETS sliding-window per-IP rate limiter protecting auth, AI, and publish routes.
  """
  @table :swink_rate_limit
  @window_sec 60
  @max_requests 30

  def init_table do
    if :ets.whereis(@table) == :undefined do
      :ets.new(@table, [:named_table, :public, :set, {:write_concurrency, true}])
    end

    :ok
  end

  @spec check(String.t(), String.t()) :: :ok | :rate_limited
  def check(ip, bucket \\ "default"), do: check(ip, bucket, @max_requests)

  @spec check(String.t(), String.t(), pos_integer()) :: :ok | :rate_limited
  def check(ip, bucket, max_requests) when is_binary(ip) and is_integer(max_requests) do
    now_min = div(System.system_time(:second), @window_sec)
    key = {bucket, ip, now_min}

    count =
      try do
        :ets.update_counter(@table, key, {2, 1}, {key, 0})
      rescue
        ArgumentError ->
          init_table()
          :ets.update_counter(@table, key, {2, 1}, {key, 0})
      end

    if count <= max_requests, do: :ok, else: :rate_limited
  end
end
