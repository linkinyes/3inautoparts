import Link from "next/link";

interface Article {
  id: string;
  slug: string;
  title: string;
  category: string;
}

interface AcademyBlockProps {
  articles: Article[];
}

const academyCategories = [
  { key: "EV_BASICS", label: "电动车基础", icon: "⚡" },
  { key: "BATTERY_SYSTEMS", label: "电池系统", icon: "🔋" },
  { key: "MOTOR_SYSTEMS", label: "电机系统", icon: "⚙️" },
  { key: "REPAIR_GUIDES", label: "维修指南", icon: "🔧" },
  { key: "VIDEO_LEARNING", label: "视频学习", icon: "🎬" },
];

export default function AcademyBlock({ articles }: AcademyBlockProps) {
  if (!articles || articles.length === 0) return null;

  return (
    <section className="py-16 px-4 bg-card">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-foreground mb-2">技术学院</h2>
        <p className="text-muted-foreground mb-8">新能源汽车技术知识学习与视频教程</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {academyCategories.map((cat) => {
            const catArticles = articles
              .filter((a) => a.category === cat.key)
              .slice(0, 2);

            return (
              <div
                key={cat.key}
                className="rounded-xl bg-card border border-border p-4 hover:border-primary/50 transition"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">{cat.icon}</span>
                  <h3 className="text-sm font-semibold text-foreground">{cat.label}</h3>
                </div>
                {catArticles.length > 0 ? (
                  <ul className="space-y-2">
                    {catArticles.map((a) => (
                      <li key={a.id}>
                        <Link
                          href={`/news/${a.slug}`}
                          className="text-xs text-muted-foreground hover:text-primary transition line-clamp-2"
                        >
                          {a.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">即将上线</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/academy"
            className="inline-flex items-center gap-2 text-primary hover:text-primary transition text-sm"
          >
            进入学院 →
          </Link>
        </div>
      </div>
    </section>
  );
}
