defmodule SwinkApi.LinktreeImporter do
  @moduledoc """
  Parses pasted Linktree export lines (`Label | https://...`) or bare URLs
  into a `page.schema.json` v1 `links` block draft.
  """

  @spec parse_lines(String.t(), pos_integer()) :: map()
  def parse_lines(raw, limit \\ 10) when is_binary(raw) do
    items =
      raw
      |> String.split(~r/\r?\n/, trim: true)
      |> Enum.map(&parse_line/1)
      |> Enum.reject(&is_nil/1)
      |> Enum.take(limit)

    %{
      "id" => "links-imported",
      "type" => "links",
      "visible" => true,
      "data" => %{"items" => items}
    }
  end

  defp parse_line(line) do
    trimmed = String.trim(line)

    case String.split(trimmed, "|", parts: 2) do
      [label, url] ->
        url = String.trim(url)
        if valid_http_url?(url), do: %{"label" => trim_label(label), "url" => url}

      [single] ->
        if valid_http_url?(single) do
          host = URI.parse(single).host || "Tautan"
          %{"label" => trim_label(host), "url" => single}
        end
    end
  end

  defp valid_http_url?(url) do
    case URI.parse(url) do
      %URI{scheme: scheme, host: host} when scheme in ["http", "https"] and is_binary(host) ->
        host != ""

      _ ->
        false
    end
  end

  defp trim_label(label), do: label |> String.trim() |> String.slice(0, 60)
end
