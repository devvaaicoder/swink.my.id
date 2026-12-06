defmodule SwinkApi.AIGuide do
  @moduledoc """
  Free-forever interactive AI guide & model routing contract (Decision D-05).
  Model chain:
    1. Primary free-tier LLM: `gemini-2.5-flash` (fast, structured JSON guidance)
    2. Secondary fallback LLM: `gemini-2.0-flash-lite`
    3. Guaranteed zero-cost fallback: local deterministic rule-based guide
  Never sends fan contacts (email/WhatsApp) or PII to any external model.
  """

  @callback suggest(niche :: String.t(), goal :: String.t()) :: {:ok, map()} | {:error, term()}

  @model_config %{
    provider: :gemini,
    gateway_origin: "https://swink-ai.my.id",
    primary_model: "gemini-2.5-flash",
    fallback_model: "gemini-2.0-flash-lite",
    endpoint_base: "https://generativelanguage.googleapis.com/v1beta/models",
    max_output_tokens: 420,
    temperature: 0.4,
    daily_limit_per_user: 15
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
                  "Berikan 3 langkah konkret menyusun panggung Swink tanpa mengubah halaman otomatis."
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
end
