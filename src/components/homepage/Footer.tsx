import { Link } from "@/i18n/routing";

export default function Footer() {
  const columns = [
    {
      title: "配件市场",
      links: [
        { label: "搜索配件", href: "/search" },
        { label: "OEM 查询", href: "/search" },
        { label: "VIN 码查询", href: "/vin" },
        { label: "零件目录", href: "/epc" },
        { label: "在线询价", href: "/inquiry" },
      ],
    },
    {
      title: "整车市场",
      links: [
        { label: "新车选购", href: "/vehicles" },
        { label: "二手车", href: "/vehicles" },
        { label: "出口服务", href: "/vehicles" },
        { label: "经销商入驻", href: "/dealer" },
      ],
    },
    {
      title: "新闻中心",
      links: [
        { label: "最新动态", href: "/news" },
        { label: "品牌新闻", href: "/news" },
        { label: "市场洞察", href: "/news" },
        { label: "行业报告", href: "/news" },
      ],
    },
    {
      title: "技术学院",
      links: [
        { label: "电动车基础", href: "/academy" },
        { label: "电池系统", href: "/academy" },
        { label: "电机系统", href: "/academy" },
        { label: "维修指南", href: "/academy" },
        { label: "视频教程", href: "/academy" },
      ],
    },
    {
      title: "关于我们",
      links: [
        { label: "平台介绍", href: "/about" },
        { label: "联系我们", href: "/contact" },
        { label: "供应商入驻", href: "/supplier" },
        { label: "隐私政策", href: "/privacy" },
      ],
    },
  ];

  return (
    <footer className="bg-background border-t border-border">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-foreground mb-4">{col.title}</h3>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-border text-center">
          <p className="text-sm text-muted-foreground">
            &copy; 2026 EPC新能源汽车生态平台
          </p>
        </div>
      </div>
    </footer>
  );
}
