import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookCheck,
  Check,
  DollarSign,
  FolderPlus,
  Plus,
  ScrollText,
  ShieldAlert,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { Skeleton } from '../../components/ui/Skeleton';
import { MagicCard } from '../../components/magicui/MagicCard';
import { NumberTicker } from '../../components/magicui/NumberTicker';
import { BlurFade } from '../../components/magicui/BlurFade';
import { DotPattern } from '../../components/magicui/DotPattern';

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('overview');
  const [userSearch, setUserSearch] = useState('');
  const [catForm, setCatForm] = useState({ name: '', description: '', color: '#6366f1' });
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'percent',
    discountValue: 25,
    usageLimit: 100,
    expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });

  const { data: overviewData, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/admin/overview')).data,
  });

  const { data: coursesData } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: async () => (await api.get('/admin/courses')).data,
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users', userSearch],
    queryFn: async () => (await api.get(`/admin/users?search=${encodeURIComponent(userSearch)}`)).data,
    enabled: tab === 'users',
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/courses/categories')).data,
    enabled: tab === 'taxonomy',
  });

  const { data: couponsData } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => (await api.get('/admin/coupons')).data,
    enabled: tab === 'taxonomy',
  });

  const { data: logsData } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs')).data,
    enabled: tab === 'logs',
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const kpis = overviewData?.kpis || {};
  const categoryDistribution = overviewData?.categoryDistribution || [];
  const courses = coursesData?.courses || [];

  const moderateCourse = async (id, payload) => {
    await api.patch(`/admin/courses/${id}/moderate`, payload);
    toast.success('Course moderation updated');
    queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
  };

  const updateUser = async (id, payload) => {
    await api.patch(`/admin/users/${id}`, payload);
    toast.success('User updated');
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', catForm);
      setCatForm({ name: '', description: '', color: '#6366f1' });
      toast.success('Category added');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating category');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', couponForm);
      setCouponForm({ ...couponForm, code: '' });
      toast.success('Coupon created');
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating coupon');
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <DotPattern className="opacity-20 lab-bg" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 relative z-10">
        <BlurFade>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Admin Control Center</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Platform governance, course moderation, user RBAC, coupons, and immutable audit trail
            </p>
          </div>
        </BlurFade>

        {/* KPIs with MagicCard + NumberTicker */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Users', value: kpis.totalUsers || 0, icon: Users, color: 'text-indigo-500' },
            { label: 'Active Learners', value: kpis.activeLearners || 0, icon: Users, color: 'text-cyan-500' },
            { label: 'Platform Revenue', value: kpis.totalRevenue || 0, prefix: '$', icon: DollarSign, color: 'text-emerald-500' },
            { label: 'Completions / Certs', value: kpis.certificatesCount || 0, icon: Award, color: 'text-violet-500' },
            { label: 'Pending Review', value: kpis.pendingCourses || 0, icon: ShieldAlert, color: 'text-amber-500' },
          ].map((card, i) => (
            <BlurFade key={card.label} delay={i * 0.04}>
              <MagicCard className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{card.label}</span>
                  <card.icon className={`w-4 h-4 ${card.color}`} />
                </div>
                <p className="text-2xl font-bold mt-2">
                  {card.prefix || ''}
                  <NumberTicker value={card.value} />
                </p>
              </MagicCard>
            </BlurFade>
          ))}
        </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Platform Analytics', icon: Award },
          { id: 'moderation', label: 'Course Moderation', icon: BookCheck, badge: kpis.pendingCourses || 0 },
          { id: 'users', label: 'User Management', icon: Users },
          { id: 'taxonomy', label: 'Categories & Coupons', icon: Tag },
          { id: 'logs', label: 'Audit Logs', icon: ScrollText },
        ]}
      />

      {tab === 'overview' && (
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
          <h3 className="text-sm font-semibold mb-4">Enrollments &amp; Courses by Category</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryDistribution}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="enrollments" fill="#6366f1" radius={[6, 6, 0, 0]} name="Enrollments" />
                <Bar dataKey="courses" fill="#10b981" radius={[6, 6, 0, 0]} name="Courses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'moderation' && (
        <DataTable
          data={courses}
          columns={[
            {
              key: 'title',
              header: 'Course',
              render: (c) => (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-zinc-100">{c.title}</p>
                  <p className="text-xs text-slate-400">{c.category} • by {c.instructor?.name}</p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (c) => (
                <Badge variant={c.status === 'published' ? 'emerald' : c.status === 'pending' ? 'amber' : 'rose'}>
                  {c.status}
                </Badge>
              ),
            },
            {
              key: 'featured',
              header: 'Featured',
              render: (c) => (
                <button
                  onClick={() => moderateCourse(c._id, { isFeatured: !c.isFeatured })}
                  className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border cursor-pointer ${
                    c.isFeatured
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-400'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${c.isFeatured ? 'fill-amber-400' : ''}`} />
                  {c.isFeatured ? 'Featured' : 'Feature'}
                </button>
              ),
            },
            {
              key: 'actions',
              header: 'Moderation',
              render: (c) => (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => moderateCourse(c._id, { status: 'published', moderationFeedback: 'Approved by Admin' })}
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => moderateCourse(c._id, { status: 'rejected', moderationFeedback: 'Needs curriculum expansion' })}
                  >
                    <X className="w-3.5 h-3.5 text-rose-500" /> Reject
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="w-full max-w-sm h-10 px-3 rounded-xl text-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800"
          />

          <DataTable
            data={usersData?.users || []}
            columns={[
              {
                key: 'user',
                header: 'User',
                render: (u) => (
                  <div className="flex items-center gap-2.5">
                    <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full" />
                    <div>
                      <p className="font-semibold text-sm">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'role',
                header: 'Role',
                render: (u) => (
                  <select
                    value={u.role}
                    onChange={(e) => updateUser(u._id, { role: e.target.value })}
                    className="h-8 px-2 rounded-lg text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 capitalize"
                  >
                    <option value="student">student</option>
                    <option value="instructor">instructor</option>
                    <option value="admin">admin</option>
                  </select>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (u) => (
                  <Badge variant={u.isActive ? 'emerald' : 'rose'}>
                    {u.isActive ? 'Active' : 'Suspended'}
                  </Badge>
                ),
              },
              {
                key: 'toggle',
                header: 'Action',
                render: (u) => (
                  <Button
                    size="sm"
                    variant={u.isActive ? 'outline' : 'primary'}
                    onClick={() => updateUser(u._id, { isActive: !u.isActive })}
                  >
                    {u.isActive ? 'Suspend' : 'Activate'}
                  </Button>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'taxonomy' && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Categories */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-indigo-500" /> Categories
            </h3>
            <form onSubmit={handleCreateCategory} className="flex gap-2">
              <input
                type="text"
                required
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="New category name..."
                className="flex-1 h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
              <Button type="submit" size="sm"><Plus className="w-3.5 h-3.5" /> Add</Button>
            </form>

            <div className="space-y-2">
              {(categoriesData?.categories || []).map((c) => (
                <div key={c._id} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold">{c.name}</span>
                    <span className="text-slate-400 ml-2">({c.courseCount || 0} courses)</span>
                  </div>
                  <button
                    onClick={async () => {
                      await api.delete(`/admin/categories/${c._id}`);
                      queryClient.invalidateQueries({ queryKey: ['categories'] });
                    }}
                    className="text-rose-500 hover:bg-rose-500/10 p-1 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Coupons */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-500" /> Promo Coupons
            </h3>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                placeholder="CODE (e.g. SPRING30)"
                className="h-9 px-3 rounded-xl text-xs uppercase bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
              <div className="flex gap-2">
                <select
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                  className="h-9 px-2 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
                >
                  <option value="percent">%</option>
                  <option value="flat">$</option>
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })}
                  className="w-full h-9 px-2 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
                />
              </div>
              <input
                type="date"
                value={couponForm.expiresAt}
                onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                className="h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
              <Button type="submit" size="sm">Create Coupon</Button>
            </form>

            <div className="space-y-2">
              {(couponsData?.coupons || []).map((cp) => (
                <div key={cp._id} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-bold text-indigo-500">{cp.code}</span>
                    <span className="ml-2 text-slate-500">
                      {cp.discountType === 'percent' ? `${cp.discountValue}% off` : `$${cp.discountValue} off`} • {cp.usedCount}/{cp.usageLimit} used
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await api.patch(`/admin/coupons/${cp._id}/toggle`);
                        queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
                      }}
                      className="cursor-pointer"
                    >
                      <Badge variant={cp.isActive ? 'emerald' : 'rose'}>{cp.isActive ? 'Active' : 'Paused'}</Badge>
                    </button>
                    <button
                      onClick={async () => {
                        await api.delete(`/admin/coupons/${cp._id}`);
                        queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
                      }}
                      className="text-rose-500 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <DataTable
          data={logsData?.logs || []}
          columns={[
            {
              key: 'time',
              header: 'Timestamp',
              render: (l) => <span className="text-xs font-mono text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>,
            },
            {
              key: 'actor',
              header: 'Actor',
              render: (l) => (
                <span className="text-xs font-medium">
                  {l.actorName} <Badge className="ml-1">{l.actorRole}</Badge>
                </span>
              ),
            },
            {
              key: 'action',
              header: 'Action',
              render: (l) => <Badge variant="indigo">{l.action}</Badge>,
            },
            {
              key: 'details',
              header: 'Details',
              render: (l) => <span className="text-xs text-slate-500 dark:text-zinc-400">{l.details}</span>,
            },
          ]}
        />
      )}
      </div>
    </div>
  );
}
