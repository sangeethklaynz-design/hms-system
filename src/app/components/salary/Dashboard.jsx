import { useOutletContext, Link } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { fmtSalary } from "../../data/salaryMockData";
import {
  Wallet, ClockAlert,
  UserPlus, Calculator, CheckSquare, BarChart3, Settings,
} from "lucide-react";

export function Dashboard() {
  const { user } = useAuth();
  const { store } = useOutletContext();

  const latest = store.payroll?.[0] || {};
  const pendingApprovals = (store.approvals || []).filter((a) => a.status === "pending").length;

  const stats = [
    {
      label: "Total Employees",
      value: store.employees?.length || 0,
      sub: "Active employees",
    },
    {
      label: "Total Payroll Cost",
      value: fmtSalary(latest.total_gross),
      sub: latest.period || "No runs yet",
    },
    {
      label: "Net Salary Paid",
      value: fmtSalary(latest.total_net),
      sub: `${latest.employee_count || 0} employees`,
    },
    {
      label: "Pending Approvals",
      value: pendingApprovals,
      sub: "Awaiting review",
    },
  ];

  const actions = [
    { to: "/salary/employees", label: "Manage Employees", icon: UserPlus },
    { to: "/salary/payroll", label: "Process Payroll", icon: Calculator },
    { to: "/salary/approvals", label: "Review Approvals", icon: CheckSquare },
    { to: "/salary/reports", label: "View Reports", icon: BarChart3 },
    { to: "/salary/settings", label: "System Settings", icon: Settings },
  ];

  return (
    <div className="p-5 space-y-5">
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Dashboard</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">
            Welcome back, <span className="text-gray-600 font-semibold">{user?.name}</span> · Billfy Salary Manager
          </p>
        </div>
        <span className="inline-flex self-start text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#01052a]/5 text-[#01052a] border border-[#01052a]/10">
          {user?.role}
        </span>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{stat.label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{stat.value}</p>
            <p className="text-[9px] text-gray-400 mt-0.5">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {actions.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-amber-300 hover:bg-amber-50/30 transition-all text-center"
            >
              <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[#01052a]">
                <Icon size={18} />
              </div>
              <span className="text-[11px] font-semibold text-gray-700">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Wallet size={14} className="text-[#01052a]" />
            <h3 className="text-sm font-semibold text-gray-800">Recent Payroll</h3>
          </div>
          <div className="space-y-2">
            {(store.payroll || []).slice(0, 3).map((run) => (
              <div
                key={run.id}
                className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100"
              >
                <div>
                  <p className="text-xs font-semibold text-gray-800">{run.period}</p>
                  <p className="text-[10px] text-gray-400">{run.employee_count} employees</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-gray-800">{fmtSalary(run.total_net)}</p>
                  <span
                    className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md ${
                      run.status === "completed"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    {run.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <ClockAlert size={14} className="text-amber-500" />
            <h3 className="text-sm font-semibold text-gray-800">Pending Approvals</h3>
          </div>
          <div className="space-y-2">
            {(store.approvals || [])
              .filter((a) => a.status === "pending")
              .map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100"
                >
                  <div>
                    <p className="text-xs font-semibold text-gray-800">{item.type}</p>
                    <p className="text-[10px] text-gray-400">{item.requester}</p>
                  </div>
                  <p className="text-[10px] text-gray-400">{item.submitted}</p>
                </div>
              ))}
            {pendingApprovals === 0 && (
              <p className="text-xs text-gray-400 text-center py-6">No pending approvals</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
