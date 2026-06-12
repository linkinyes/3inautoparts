import Link from "next/link";

export default function PartnersPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-24">
        <h1 className="text-3xl font-bold text-foreground mb-6">成为供应商</h1>
        <p className="text-lg text-muted-foreground mb-4">
          加入 EPC 汽车配件平台，为全球买家提供优质配件供应服务。
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div className="rounded-xl bg-card border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-2">全球买家网络</h3>
            <p className="text-muted-foreground text-sm">
              触达来自全球的新能源和传统燃油车配件买家，拓展海外业务渠道。
            </p>
          </div>
          <div className="rounded-xl bg-card border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-2">即时询价通知</h3>
            <p className="text-muted-foreground text-sm">
              收到询价后即时邮件通知，快速响应买家需求，不错过任何商机。
            </p>
          </div>
          <div className="rounded-xl bg-card border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-2">零入驻费用</h3>
            <p className="text-muted-foreground text-sm">
              免费入驻，按成交付费。零风险开启线上配件贸易业务。
            </p>
          </div>
          <div className="rounded-xl bg-card border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-2">简易管理后台</h3>
            <p className="text-muted-foreground text-sm">
              简洁直观的商家后台，轻松管理报价、订单和客户沟通。
            </p>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/partners/apply"
            className="inline-flex items-center px-8 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary hover:brightness-90 transition"
          >
            立即申请入驻
          </Link>
        </div>
      </div>
    </div>
  );
}