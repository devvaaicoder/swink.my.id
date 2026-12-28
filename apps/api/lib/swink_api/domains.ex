defmodule SwinkApi.Domains do
  @moduledoc """
  Zero-touch domain routing contract for both hosted (swink.my.id) and custom domains.
  - Hosted (free+): swink.my.id/{slug} canonical + {slug}.swink.my.id 301 redirect.
  - Custom (xrv+):  CNAME -> cname.swink.my.id verified automatically (pending_dns -> active).
  """

  @reserved MapSet.new([
              "admin", "api", "www", "app", "login", "swink", "support", "studio",
              "daftar", "masuk", "pengaturan", "template", "fitur", "artikel", "harga",
              "panduan", "privasi", "ketentuan", "lapor", "blog", "sitemap", "robots", "cname", "health",
              "dev", "contoh", "preview", "bayar", "dashboard", "media"
            ])

  @slug_regex ~r/^[a-z0-9-]{3,24}$/
  @host_regex ~r/^(?!-)[a-z0-9-]{1,63}(?<!-)(\.[a-z0-9-]{1,63})+$/
  @cname_target "cname.swink.my.id"

  @spec validate_slug(String.t()) :: {:ok, String.t()} | {:error, :invalid | :reserved}
  def validate_slug(raw) when is_binary(raw) do
    slug = raw |> String.trim() |> String.downcase()

    cond do
      MapSet.member?(@reserved, slug) -> {:error, :reserved}
      Regex.match?(@slug_regex, slug) -> {:ok, slug}
      true -> {:error, :invalid}
    end
  end

  @spec hosted_routes(String.t()) :: map()
  def hosted_routes(slug) do
    %{
      canonical: "https://swink.my.id/#{slug}",
      subdomain: "https://#{slug}.swink.my.id",
      pro_stage: "https://swink-xrvlv.my.id/#{slug}",
      ai_gateway: "https://swink-ai.my.id",
      redirect_status: 301,
      auto_active: true
    }
  end

  @spec prepare_custom_domain(String.t(), atom() | String.t()) ::
          {:ok, map()} | {:error, :plan_required | :invalid_hostname}
  def prepare_custom_domain(hostname, plan) do
    if SwinkApi.Plans.get(plan).custom_domain do
      clean = hostname |> String.trim() |> String.downcase()

      if Regex.match?(@host_regex, clean) and not String.ends_with?(clean, "swink.my.id") do
        {:ok,
         %{
           hostname: clean,
           cname_target: @cname_target,
           status: "pending_dns",
           dns_instruction: "Tambahkan record CNAME #{clean} -> #{@cname_target}"
         }}
      else
        {:error, :invalid_hostname}
      end
    else
      {:error, :plan_required}
    end
  end
end
