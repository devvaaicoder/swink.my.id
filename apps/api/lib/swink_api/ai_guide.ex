defmodule SwinkApi.AIGuide do
  @moduledoc """
  Free-forever interactive AI guide & model routing contract (Decision D-05).
  Model chain: one explicitly enabled Gemini call, then zero-cost local fallback.
  The router reserves one persistent, paid-account budget slot before invoking it.
  Never sends fan contacts (email/WhatsApp) or PII to any external model.
  """

  @callback suggest(niche :: String.t(), goal :: String.t()) :: {:ok, map()} | {:error, term()}

  @model_config %{
    provider: :gemini,
    gateway_origin: "https://swink-ai.my.id",
    primary_model: "gemini-2.5-flash",
    fallback_model: "rule-based-fallback",
    endpoint_base: "https://generativelanguage.googleapis.com/v1beta/models",
    max_output_tokens: 420,
    temperature: 0.4,
    daily_limit_per_user: 3
  }

  @guides %{
    "dj" => %{
      title: "Panduan Panggung DJ / Nightlife",
      steps: [
        "Layar 1: Profil + 3 tombol utama (Tiket malam ini, Mixtape, Booking).",
        "Layar 2 (Bento Permanen): Ringkas genre, kota asal, dan pencapaian gig.",
        "Layar 3: Lineup & Mixtape (lanjut ke Custom Schedule + Footer Booking di swink.xrv+)."
      ]
    },
    "dev" => %{
      title: "Panduan Panggung Developer",
      steps: [
        "Layar 1: Profil + link GitHub, Blog, dan Sponsor.",
        "Layar 2 (Bento Permanen): Pilih Mode Ringkas + Pembungkus Kosong untuk portofolio bersih.",
        "Layar 3: Projects Open Source + Peta Arsitektur."
      ]
    },
    "yt" => %{
      title: "Panduan Panggung YouTube",
      steps: [
        "Layar 1: Profil + tombol Subscribe, Video Terbaru, dan Merch.",
        "Layar 2: Sorot episode terbaru 16:9 dengan Pembungkus Solid Matte.",
        "Layar 3: Playlist Pilihan + Footer Media Kit."
      ]
    },
    "sm" => %{
      title: "Panduan Panggung TikTok / Instagram",
      steps: [
        "Layar 1: Profil + tombol TikTok, Kode Promo, dan Media Kit.",
        "Layar 2: Tampilkan angka sorotan & kode promo utama.",
        "Layar 3: Katalog Afiliasi + Paket Endorse Brand."
      ]
    },
    "apartment" => %{
      title: "Panduan Panggung Apartment / Property",
      steps: ["Layar 1: Profil dan kontak resmi.", "Layar 2: Tampilkan tipe unit, fasilitas dan lokasi berdasarkan informasi yang kamu isi.", "Layar 3: Galeri, brosur dan kontak booking."]
    },
    "gm" => %{
      title: "Panduan Panggung Gaming / Streamer",
      steps: [
        "Layar 1: Profil + tombol Live Stream, QRIS, dan Discord.",
        "Layar 2: Countdown Live Arena + jadwal harian.",
        "Layar 3: Setup Gear & Footer Dukungan QRIS."
      ]
    }
  }

  @spec model_config() :: map()
  def model_config, do: @model_config

  @spec sanitize_prompt(String.t()) :: String.t()
  def sanitize_prompt(text) when is_binary(text) do
    text
    |> String.replace(~r/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, "[redacted-email]")
    |> String.replace(~r/\+?\d[\d\s-]{8,}\d/, "[redacted-phone]")
    |> String.slice(0, 400)
  end

  @spec build_gemini_payload(String.t(), String.t()) :: map()
  def build_gemini_payload(niche, user_goal) do
    clean_goal = sanitize_prompt(user_goal)

    %{
      contents: [
        %{
          role: "user",
          parts: [
            %{
              text:
                "Kamu Pemandu AI Swink (Bahasa Indonesia, singkat, jujur). " <>
                  "Niche: #{niche}. Tujuan kreator: #{clean_goal}. " <>
                  "Berikan 3 langkah konkret Bahasa Indonesia. Jangan mengarang fakta, tautan, nominal, atau hasil kerja; jangan mengubah halaman otomatis."
            }
          ]
        }
      ],
      generationConfig: %{
        temperature: @model_config.temperature,
        maxOutputTokens: @model_config.max_output_tokens
      }
    }
  end

  @spec fallback(String.t()) :: {:ok, map()}
  def fallback(niche) do
    {:ok, Map.get(@guides, niche, @guides["dj"])}
  end

  def normalize_niche(niche) when is_binary(niche), do: if(Map.has_key?(@guides, niche), do: niche, else: "dj")
  def provider_enabled?, do: System.get_env("AI_PROVIDER_ENABLED") == "true" and (System.get_env("GEMINI_API_KEY") || "") != ""

  def local(niche) do
    {:ok, guide} = fallback(normalize_niche(niche))
    {:ok, Map.put(guide, :source, "rule-based-fallback")}
  end

  @spec suggest_live(String.t(), String.t()) :: {:ok, map()}
  def suggest_live(niche, goal) do
    api_key = System.get_env("GEMINI_API_KEY") || ""

    if provider_enabled?() do
      # Only fixed niche/goal categories are sent to the model. No personal brief,
      # account identity, URLs, payment data or fan contacts leave Swink.
      niche = normalize_niche(niche)
      goal = if goal in ["profil", "tautan", "layout", "seo"], do: goal, else: "layout"
      case call_gemini(@model_config.primary_model, api_key, niche, goal) do
        {:ok, result} -> {:ok, result}
        :error -> local(niche)
      end
    else
      local(niche)
    end
  end

  defp call_gemini(model, api_key, niche, goal) do
    url = "#{@model_config.endpoint_base}/#{model}:generateContent"
    payload = build_gemini_payload(niche, goal)

    case Req.post(url, json: payload, headers: [{"x-goog-api-key", api_key}], receive_timeout: 8_000, retry: false) do
      {:ok,
       %Req.Response{
         status: 200,
         body: %{"candidates" => [%{"content" => %{"parts" => [%{"text" => text} | _]}} | _]}
       }} ->
        steps =
          text
          |> String.split(~r/\r?\n/, trim: true)
          |> Enum.map(&String.trim/1)
          |> Enum.reject(&(&1 == "" or Regex.match?(~r/https?:\/\/|www\./i, &1)))
          |> Enum.map(&String.slice(&1, 0, 300))
          |> Enum.take(4)

        if steps == [], do: :error, else: {:ok, %{title: "Saran AI Swink (#{String.upcase(niche)})", steps: steps, source: model}}

      _ ->
        :error
    end
  end
end
