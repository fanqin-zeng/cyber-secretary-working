using System.IO;
using System.Windows;
using System.Windows.Media;

namespace CyberSecretary;

internal sealed record Skin(string Id, string Name, bool Dark, string Canvas, string Surface,
    string Header, string Line, string Ink, string Muted, string Accent, string AccentInk,
    string Selection, bool Flat = false, int Radius = 12, string Group = "")
{
    public string Category => string.IsNullOrEmpty(Group) ? (Dark ? "简约 · 黑暗" : "简约 · 明亮") : Group;
}

internal static class Appearance
{
    public static IReadOnlyList<Skin> Skins { get; } = [
        new("sage", "浅绿卡片", false, "#EEF2EE", "#FFFFFF", "#F2F6F2", "#CCD9CF", "#263934", "#566861", "#317264", "#FFFFFF", "#DBEFE7", Radius: 16),
        new("paper", "暖白无框", false, "#FAF8F4", "#FAF8F4", "#F2EFE9", "#DBD5CB", "#302C29", "#655E56", "#276C62", "#FFFFFF", "#DDEEE7", Flat: true, Radius: 0),
        new("mist", "蓝灰", false, "#E8EFF8", "#F8FBFF", "#E4EDF8", "#B9CAE0", "#223650", "#4C627E", "#285EAA", "#FFFFFF", "#DDEAFE", Radius: 10),
        new("sand", "暖砂", false, "#F5EEE5", "#FFFCF7", "#F4E9DB", "#DCCAB7", "#412F27", "#6D5749", "#8A5034", "#FFFFFF", "#F2DFCB"),
        new("lilac", "浅藤紫", false, "#F0ECF8", "#FDFCFF", "#F1EAF9", "#D9CDE8", "#352B46", "#635572", "#67459A", "#FFFFFF", "#EDE0FB"),
        new("snow", "纯白极简", false, "#F6F6F4", "#FFFFFF", "#F7F7F5", "#E1E1DD", "#111111", "#6C6C68", "#141414", "#FFFFFF", "#ECECEA", Radius: 10),
        new("sakura", "樱粉", false, "#FBF1F4", "#FFFBFC", "#FBECF1", "#F0D3DD", "#3A2129", "#8A6370", "#C2416B", "#FFFFFF", "#F9DDE6", Radius: 16),
        new("glacier", "冰川", false, "#EDF5F7", "#FBFEFF", "#E9F3F6", "#C8DFE5", "#15323A", "#58757D", "#1A7A8C", "#FFFFFF", "#D6EEF3", Radius: 14),
        new("graphite", "石墨", true, "#15171A", "#1E2125", "#24282D", "#3C434C", "#F0F2F5", "#B0B8C2", "#A3C7EE", "#142336", "#304156", Flat: true, Radius: 0),
        new("midnight", "午夜蓝", true, "#0F1727", "#162137", "#1B2942", "#394D70", "#E7EFFC", "#A9BAD5", "#8CB7FF", "#122344", "#283F65", Radius: 10),
        new("forest", "墨绿", true, "#111D19", "#192923", "#20332B", "#3B584B", "#E7F3EC", "#A8C3B4", "#8ED4B0", "#122B22", "#284C3D", Radius: 16),
        new("plum", "暗紫", true, "#1A1523", "#251E31", "#302540", "#524166", "#F1EAF8", "#C3B1D3", "#C7A4F4", "#271639", "#47345F"),
        new("ember", "深栗", true, "#211814", "#2B211B", "#362921", "#584439", "#F8EFE8", "#CDB7A8", "#F1B48C", "#372017", "#52392C"),
        new("ink", "纯黑极简", true, "#000000", "#0C0C0C", "#111111", "#2A2A2A", "#F4F4F4", "#8C8C8C", "#F4F4F4", "#000000", "#262626", Radius: 10),
        new("nord", "极夜", true, "#242933", "#2E3440", "#3B4252", "#4C566A", "#ECEFF4", "#A3ACBD", "#88C0D0", "#1F2A33", "#434C5E"),
        new("wine", "酒红", true, "#1A0E12", "#241419", "#301B23", "#4D2C37", "#F7EAEE", "#B0909B", "#E88AA6", "#3A0F1D", "#4A2633", Radius: 14),
        new("reimu", "博丽灵梦印象", false, "#FBF5F1", "#FFFDFB", "#FCEFEB", "#EDD5CF", "#2C1A1A", "#84605B", "#C8102E", "#FFFFFF", "#FBE0DF", Radius: 14, Group: "东方 Project 印象"),
        new("marisa", "魔理沙印象", true, "#121018", "#1B1822", "#26222F", "#3D3749", "#F7F2E7", "#A89F8E", "#F2C94C", "#2B1F04", "#3B3322", Radius: 14, Group: "东方 Project 印象"),
        new("patchouli", "帕秋莉印象", false, "#F4EFF9", "#FEFCFF", "#F3EAFA", "#DFD0EC", "#33244A", "#786890", "#8A4FB5", "#FFFFFF", "#ECDFF8", Radius: 16, Group: "东方 Project 印象"),
        new("aya", "射命丸文印象", false, "#F8F4EF", "#FFFDFA", "#F5EEE6", "#E4D6C8", "#242026", "#786B68", "#C83228", "#FFFFFF", "#FAE2DC", Radius: 14, Group: "东方 Project 印象"),
        new("nyan", "彩虹猫", true, "#0C2348", "#11294F", "#183563", "#2D4F82", "#F3F7FF", "#9DB1D4", "#FF99CC", "#3D0B26", "#2A4A7E", Group: "萌宠伙伴"),
        new("capybara", "卡皮巴拉", false, "#F3EADB", "#FFFAF1", "#F6EADB", "#E3D1B8", "#3A291B", "#806650", "#A2622C", "#FFFFFF", "#F2E0C4", Radius: 18, Group: "萌宠伙伴"),
        new("cat", "猫猫", false, "#F8F3F1", "#FFFFFF", "#F8EFEC", "#EADAD4", "#352B29", "#84736E", "#D46B7E", "#FFFFFF", "#FBE3E8", Radius: 20, Group: "萌宠伙伴"),
        new("happydog", "快乐小狗", false, "#FFF6E6", "#FFFDF8", "#FFF0D8", "#F0DBB8", "#3A2A1A", "#876B4E", "#2F7FD1", "#FFFFFF", "#FDE9C4", Radius: 20, Group: "萌宠伙伴"),
        new("meadow", "自由田野", false, "#EEF5E4", "#FFFFFA", "#F1F7E6", "#D4E2C2", "#22321A", "#617350", "#4A8A2C", "#FFFFFF", "#E1F0D0", Radius: 16, Group: "自然 · 意境"),
        new("starry", "浪漫星空", true, "#0A0A22", "#13133A", "#1C1C4A", "#33336E", "#F0ECFF", "#A29BD4", "#FFC1E3", "#3B1030", "#2E2B66", Radius: 16, Group: "自然 · 意境"),
        new("zen", "禅", false, "#F1EEE5", "#FAF8F2", "#EFEBE0", "#DBD4C3", "#1F1D19", "#6D675C", "#3F5A46", "#FFFFFF", "#E3E8DC", Flat: true, Radius: 2, Group: "自然 · 意境"),
        new("aurora", "极光", true, "#06141A", "#0B1F26", "#11292F", "#1F4148", "#E9FBF6", "#87B5AA", "#6CF2C2", "#052219", "#17413C", Radius: 16, Group: "自然 · 意境"),
        new("metal", "金属质感", false, "#D8DBDF", "#F4F5F6", "#E3E6E9", "#A9B0B8", "#1B1F25", "#5B636E", "#3B6EA5", "#FFFFFF", "#D9E4EF", Radius: 8, Group: "质感 · 材料"),
        new("gunmetal", "金属 · 枪灰", true, "#1A1D21", "#24282D", "#2E3339", "#4A525C", "#EEF1F4", "#959EAA", "#C9D3DE", "#1A1F25", "#3A424C", Radius: 8, Group: "质感 · 材料"),
        new("bubble", "泡沫", false, "#E6F5FA", "#F7FCFE", "#E8F7FC", "#B7DDEA", "#12384A", "#557886", "#1789B0", "#FFFFFF", "#CDEFFA", Radius: 20, Group: "质感 · 材料"),
        new("marble", "大理石", false, "#F2F0EC", "#FDFCFA", "#F1EEE9", "#DDD7CF", "#26231F", "#7A7268", "#8A6A2C", "#FFFFFF", "#EFE6D2", Radius: 10, Group: "质感 · 材料"),
        new("urban", "都市男人", true, "#15171A", "#1D2024", "#262A2F", "#3B4047", "#EDECE9", "#9F9C95", "#C98D55", "#24160A", "#3A3129", Radius: 6, Group: "都市 · 潮流"),
        new("mcd", "麦麦", false, "#FFF5DC", "#FFFDF7", "#FFEFC2", "#F0D89E", "#27251F", "#7A6F57", "#DA291C", "#FFFFFF", "#FFE39A", Radius: 16, Group: "都市 · 潮流"),
        new("cyber", "赛博霓虹", true, "#090511", "#110A1E", "#1A1030", "#3B2566", "#F4ECFF", "#A28FC6", "#00E5FF", "#00181C", "#2A1A4A", Radius: 4, Group: "都市 · 潮流"),
        new("metro", "地铁线路", false, "#F3F4F6", "#FFFFFF", "#F5F6F8", "#DDE1E6", "#1B2130", "#687183", "#0072CE", "#FFFFFF", "#DCECFB", Radius: 14, Group: "都市 · 潮流"),
        new("win98", "Windows 经典", false, "#008080", "#C0C0C0", "#C0C0C0", "#808080", "#000000", "#404040", "#000080", "#FFFFFF", "#A6CAF0", Radius: 0, Group: "复古 · 怀旧"),
        new("gameboy", "掌机绿屏", false, "#96AD4A", "#CBD896", "#B4C66E", "#6F8F2A", "#0F380F", "#306230", "#306230", "#D5E0A4", "#A9C25A", Radius: 6, Group: "复古 · 怀旧"),
        new("terminal", "复古终端", true, "#040904", "#071107", "#0B1B0B", "#1E4A1E", "#B6FFB6", "#5FAE5F", "#39FF6A", "#001A06", "#10361A", Radius: 2, Group: "复古 · 怀旧"),
        new("newspaper", "旧报纸", false, "#E9E3D3", "#F4F0E4", "#EBE5D5", "#BDB29B", "#1A1815", "#6A6254", "#1A1815", "#F4F0E4", "#DFD6C1", Flat: true, Radius: 0, Group: "复古 · 怀旧")
    ];

    public static Skin Load(string directory)
    {
        try
        {
            string id = File.ReadAllText(Path.Combine(directory, "skin.txt")).Trim();
            if (id is "linedog" or "memecat") id = "cat";
            if (id is "remilia" or "kokoro") id = "aya";
            return Skins.FirstOrDefault(skin => skin.Id == id) ?? Skins[0];
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            return Skins[0];
        }
    }

    public static void Save(string directory, Skin skin)
    {
        Directory.CreateDirectory(directory);
        string path = Path.Combine(directory, "skin.txt");
        string temporary = path + ".tmp";
        File.WriteAllText(temporary, skin.Id);
        File.Move(temporary, path, overwrite: true);
    }

    public static void Apply(ResourceDictionary resources, Skin skin)
    {
        bool dark = skin.Dark;
        var colors = new Dictionary<string, string>
        {
            ["Canvas"] = skin.Canvas, ["Surface"] = skin.Surface, ["Header"] = skin.Header,
            ["Line"] = skin.Line, ["Ink"] = skin.Ink, ["Muted"] = skin.Muted, ["Accent"] = skin.Accent,
            ["AccentInk"] = skin.AccentInk, ["Selection"] = skin.Selection,
            ["Critical"] = dark ? "#39282B" : "#FFF0EB",
            ["CriticalSelected"] = dark ? "#51353B" : "#F8DCD5",
            ["Danger"] = dark ? "#FFB6A7" : "#9B4939",
            ["Soon"] = dark ? "#363022" : "#FFF8E3",
            ["SoonSelected"] = dark ? "#51452B" : "#F6EAC6",
            ["Warning"] = dark ? "#F2CF83" : "#786021",
            ["Completed"] = dark ? "#292E36" : "#F1F2F3",
            ["CompletedSelected"] = dark ? "#39404B" : "#E3E7E9",
            ["CompletedBadge"] = dark ? "#363D47" : "#E5E8E9",
            ["OverdueBadge"] = dark ? "#502F33" : "#F8E1D9",
            ["RestColumn"] = dark ? skin.Header : "#F5F6F1",
            ["UnknownColumn"] = dark ? skin.Canvas : "#FAFAF6"
        };
        foreach (var (name, color) in colors)
        {
            var brush = new SolidColorBrush((Color)ColorConverter.ConvertFromString(color));
            brush.Freeze();
            resources[name] = brush;
        }
        resources["PanelRadius"] = new CornerRadius(skin.Radius);
        resources["ChartBorder"] = new Thickness(skin.Flat ? 0 : 1);
        resources["TableBorder"] = skin.Flat ? new Thickness(0, 1, 0, 0) : new Thickness(1);
    }

    public static Brush Brush(string name) => (Brush)Application.Current.FindResource(name);
}
