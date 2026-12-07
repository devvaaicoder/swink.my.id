defmodule SwinkApi.Plans do
  @moduledoc """
  Server-side plan entitlements mirroring `packages/blocks/src/plans.ts`.
  Always enforced on save/publish; client plan switcher is preview-only.
  """

  @type plan :: :free | :xrv | :xlv

  @entitlements %{
    free: %{
      max_screens: 3,
      custom_sections: 0,
      watermark: true,
      custom_cover: false,
      custom_bg: false,
      custom_fonts: false,
      custom_domain: false,
      zero_code_landing: :none,
      max_landing_elements: 0
    },
    xrv: %{
      max_screens: 7,
      custom_sections: 3,
      watermark: false,
      custom_cover: true,
      custom_bg: true,
      custom_fonts: false,
      custom_domain: true,
      zero_code_landing: :half,
      max_landing_elements: 2
    },
    xlv: %{
      max_screens: 10,
      custom_sections: 6,
      watermark: false,
      custom_cover: true,
      custom_bg: true,
      custom_fonts: true,
      custom_domain: true,
      zero_code_landing: :full,
      max_landing_elements: 5
    }
  }

  @spec get(plan() | String.t()) :: map()
  def get(:xrv), do: @entitlements.xrv
  def get(:xlv), do: @entitlements.xlv
  def get("xrv"), do: @entitlements.xrv
  def get("xlv"), do: @entitlements.xlv
  def get(_), do: @entitlements.free

  @spec enforce_on_doc(map(), plan() | String.t()) :: map()
  def enforce_on_doc(doc, plan) when is_map(doc) do
    limits = get(plan)

    doc
    |> maybe_strip_cover(limits.custom_cover)
    |> cap_blocks(limits.max_screens)
  end

  defp maybe_strip_cover(%{"profile" => profile} = doc, false) when is_map(profile) do
    %{doc | "profile" => Map.put(profile, "coverKey", nil)}
  end

  defp maybe_strip_cover(doc, _), do: doc

  defp cap_blocks(%{"blocks" => blocks} = doc, max_screens) when is_list(blocks) do
    %{doc | "blocks" => Enum.take(blocks, max_screens)}
  end

  defp cap_blocks(doc, _), do: doc
end
