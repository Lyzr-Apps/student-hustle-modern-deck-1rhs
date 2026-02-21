'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  FiDollarSign,
  FiTrendingUp,
  FiPieChart,
  FiBriefcase,
  FiUsers,
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiExternalLink,
  FiAlertTriangle,
  FiCheckCircle,
  FiMenu,
  FiX,
  FiChevronRight,
  FiHome,
  FiCreditCard,
  FiArrowUpRight,
  FiArrowDownRight,
  FiLoader,
  FiRefreshCw,
  FiTarget,
  FiZap,
  FiActivity,
  FiMapPin,
  FiTag,
} from 'react-icons/fi'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip } from 'recharts'

// ======== TYPES ========

interface Expense {
  id: string
  amount: number
  category: string
  description: string
  date: string
}

interface Income {
  id: string
  amount: number
  source: string
  category: string
  date: string
}

interface SplitMember {
  name: string
  share: number
  paid: boolean
}

interface SplitGroup {
  id: string
  name: string
  totalAmount: number
  members: SplitMember[]
  description: string
  date: string
}

interface BudgetAlert {
  category: string
  spent: number
  budget: number
  percentage: number
  status: string
}

interface SpendingBreakdown {
  category: string
  amount: number
  percentage: number
}

interface SavingsTip {
  tip: string
  potentialSaving: string
}

interface Opportunity {
  title: string
  platform: string
  estimatedPay: string
  category: string
  description: string
  applyUrl: string
  locationType: string
}

interface InsightsData {
  totalSpent: number
  totalIncome: number
  netSavings: number
  budgetAlerts: BudgetAlert[]
  spendingBreakdown: SpendingBreakdown[]
  savingsTips: SavingsTip[]
  trendAnalysis: string
  overallHealthScore: number
  healthLabel: string
}

interface GigFinderData {
  opportunities: Opportunity[]
  searchSummary: string
  totalFound: number
  skillsMatched: string[]
}

// ======== CONSTANTS ========

const AGENT_INSIGHTS = '69996424730bbd74d53e8b38'
const AGENT_GIGS = '69996425a63b170a3b817174'

const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Shopping', 'Education', 'Health', 'Utilities', 'Other']
const INCOME_CATEGORIES = ['Freelance', 'Part-time', 'Allowance', 'Other']
const GIG_CATEGORIES = ['Writing', 'Design', 'Coding', 'Tutoring', 'Delivery', 'Data Entry', 'Marketing', 'Other']

const DEFAULT_BUDGETS: Record<string, number> = {
  Food: 300,
  Transport: 150,
  Entertainment: 100,
  Shopping: 200,
  Education: 250,
  Health: 100,
  Utilities: 150,
  Other: 100,
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#10b981',
  Transport: '#3b82f6',
  Entertainment: '#8b5cf6',
  Shopping: '#f59e0b',
  Education: '#06b6d4',
  Health: '#ef4444',
  Utilities: '#6366f1',
  Other: '#78716c',
}

const PIE_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#06b6d4', '#ef4444', '#6366f1', '#78716c']

type NavSection = 'dashboard' | 'expenses' | 'income' | 'shared' | 'opportunities'

// ======== SAMPLE DATA ========

const SAMPLE_EXPENSES: Expense[] = [
  { id: 's1', amount: 45.50, category: 'Food', description: 'Grocery shopping at Whole Foods', date: '2026-02-20' },
  { id: 's2', amount: 12.00, category: 'Transport', description: 'Uber ride to campus', date: '2026-02-19' },
  { id: 's3', amount: 29.99, category: 'Entertainment', description: 'Netflix monthly subscription', date: '2026-02-18' },
  { id: 's4', amount: 89.00, category: 'Shopping', description: 'New running shoes', date: '2026-02-17' },
  { id: 's5', amount: 150.00, category: 'Education', description: 'Online course - React Advanced', date: '2026-02-15' },
  { id: 's6', amount: 35.00, category: 'Health', description: 'Gym membership', date: '2026-02-14' },
  { id: 's7', amount: 85.00, category: 'Utilities', description: 'Internet and phone bill', date: '2026-02-13' },
  { id: 's8', amount: 22.50, category: 'Food', description: 'Lunch at campus cafe', date: '2026-02-12' },
]

const SAMPLE_INCOME: Income[] = [
  { id: 'si1', amount: 1200.00, source: 'Web Development Project', category: 'Freelance', date: '2026-02-15' },
  { id: 'si2', amount: 600.00, source: 'Part-time Library Assistant', category: 'Part-time', date: '2026-02-10' },
  { id: 'si3', amount: 200.00, source: 'Monthly allowance', category: 'Allowance', date: '2026-02-01' },
  { id: 'si4', amount: 350.00, source: 'Logo design for startup', category: 'Freelance', date: '2026-02-05' },
]

const SAMPLE_SPLITS: SplitGroup[] = [
  {
    id: 'sg1', name: 'Dinner at Olive Garden', totalAmount: 120.00, description: 'Group dinner', date: '2026-02-18',
    members: [
      { name: 'You', share: 40, paid: true },
      { name: 'Alex', share: 40, paid: false },
      { name: 'Jordan', share: 40, paid: true },
    ],
  },
  {
    id: 'sg2', name: 'Road Trip Gas', totalAmount: 80.00, description: 'Gas for weekend road trip', date: '2026-02-16',
    members: [
      { name: 'You', share: 20, paid: true },
      { name: 'Sam', share: 20, paid: false },
      { name: 'Riley', share: 20, paid: false },
      { name: 'Morgan', share: 20, paid: true },
    ],
  },
]

// ======== HELPERS ========

function genId(): string {
  return Math.random().toString(36).substring(2, 11)
}

function formatCurrency(n: number): string {
  return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function formatDate(d: string): string {
  if (!d) return ''
  const date = new Date(d + 'T00:00:00')
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function getProgressColor(pct: number): string {
  if (pct < 60) return 'bg-emerald-500'
  if (pct < 80) return 'bg-yellow-500'
  if (pct < 90) return 'bg-orange-500'
  return 'bg-red-500'
}

function getCategoryColor(cat: string): string {
  return CATEGORY_COLORS[cat] ?? '#78716c'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ======== ERROR BOUNDARY ========

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ======== STAT CARD ========

function StatCard({ icon, label, value, trend, trendUp }: { icon: React.ReactNode; label: string; value: string; trend?: string; trendUp?: boolean }) {
  return (
    <Card className="bg-card border-border shadow-md">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2 rounded-lg bg-secondary">{icon}</div>
          {trend && (
            <div className={`flex items-center gap-1 text-xs font-medium ${trendUp ? 'text-emerald-400' : 'text-red-400'}`}>
              {trendUp ? <FiArrowUpRight className="w-3 h-3" /> : <FiArrowDownRight className="w-3 h-3" />}
              {trend}
            </div>
          )}
        </div>
        <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider mb-1">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </CardContent>
    </Card>
  )
}

// ======== SIDEBAR NAV ITEM ========

function NavItem({ icon, label, active, onClick, collapsed }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void; collapsed?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${active ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
    >
      <span className="flex-shrink-0">{icon}</span>
      {!collapsed && <span>{label}</span>}
    </button>
  )
}

// ======== SELECT DROPDOWN (inline) ========

function SimpleSelect({ value, onChange, options, placeholder, className }: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string; className?: string }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring ${className ?? ''}`}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

// ======== MAIN PAGE ========

export default function Page() {
  // --- Nav State ---
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [mounted, setMounted] = useState(false)

  // --- Data State ---
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [incomes, setIncomes] = useState<Income[]>([])
  const [splits, setSplits] = useState<SplitGroup[]>([])

  // --- Modals ---
  const [showAddExpense, setShowAddExpense] = useState(false)
  const [showAddIncome, setShowAddIncome] = useState(false)
  const [showAddSplit, setShowAddSplit] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [editingIncome, setEditingIncome] = useState<Income | null>(null)

  // --- Form State ---
  const [expenseForm, setExpenseForm] = useState({ amount: '', category: 'Food', description: '', date: '' })
  const [incomeForm, setIncomeForm] = useState({ amount: '', source: '', category: 'Freelance', date: '' })
  const [splitForm, setSplitForm] = useState({ name: '', totalAmount: '', description: '', date: '', memberNames: '' })

  // --- Filter State ---
  const [expenseSearch, setExpenseSearch] = useState('')
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('')

  // --- Agent State ---
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [insightsData, setInsightsData] = useState<InsightsData | null>(null)
  const [insightsError, setInsightsError] = useState('')
  const [gigsLoading, setGigsLoading] = useState(false)
  const [gigsData, setGigsData] = useState<GigFinderData | null>(null)
  const [gigsError, setGigsError] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // --- Gig Finder Form ---
  const [gigSkills, setGigSkills] = useState('')
  const [gigCategory, setGigCategory] = useState('')
  const [gigLocation, setGigLocation] = useState('Both')

  // --- Status Messages ---
  const [statusMsg, setStatusMsg] = useState('')

  // --- localStorage persistence ---
  useEffect(() => {
    setMounted(true)
    try {
      const savedExpenses = localStorage.getItem('smartspend_expenses')
      const savedIncomes = localStorage.getItem('smartspend_incomes')
      const savedSplits = localStorage.getItem('smartspend_splits')
      if (savedExpenses) setExpenses(JSON.parse(savedExpenses))
      if (savedIncomes) setIncomes(JSON.parse(savedIncomes))
      if (savedSplits) setSplits(JSON.parse(savedSplits))
    } catch { /* ignore parse errors */ }
  }, [])

  useEffect(() => {
    if (!mounted) return
    try { localStorage.setItem('smartspend_expenses', JSON.stringify(expenses)) } catch {}
  }, [expenses, mounted])

  useEffect(() => {
    if (!mounted) return
    try { localStorage.setItem('smartspend_incomes', JSON.stringify(incomes)) } catch {}
  }, [incomes, mounted])

  useEffect(() => {
    if (!mounted) return
    try { localStorage.setItem('smartspend_splits', JSON.stringify(splits)) } catch {}
  }, [splits, mounted])

  // --- Active Data (real or sample) ---
  const activeExpenses = sampleMode && expenses.length === 0 ? SAMPLE_EXPENSES : expenses
  const activeIncomes = sampleMode && incomes.length === 0 ? SAMPLE_INCOME : incomes
  const activeSplits = sampleMode && splits.length === 0 ? SAMPLE_SPLITS : splits

  // --- Computed Values ---
  const totalSpent = activeExpenses.reduce((s, e) => s + e.amount, 0)
  const totalIncome = activeIncomes.reduce((s, i) => s + i.amount, 0)
  const totalBudget = Object.values(DEFAULT_BUDGETS).reduce((s, v) => s + v, 0)
  const budgetRemaining = totalBudget - totalSpent

  const spendingByCategory = EXPENSE_CATEGORIES.map((cat) => {
    const spent = activeExpenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0)
    return { category: cat, spent, budget: DEFAULT_BUDGETS[cat] ?? 100, percentage: DEFAULT_BUDGETS[cat] ? Math.round((spent / DEFAULT_BUDGETS[cat]) * 100) : 0 }
  }).filter((c) => c.spent > 0)

  const recentExpenses = [...activeExpenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)

  // --- Expense CRUD ---
  const handleAddExpense = () => {
    if (!expenseForm.amount || !expenseForm.description || !expenseForm.date) return
    const newExp: Expense = {
      id: genId(),
      amount: parseFloat(expenseForm.amount),
      category: expenseForm.category,
      description: expenseForm.description,
      date: expenseForm.date,
    }
    setExpenses((prev) => [...prev, newExp])
    setExpenseForm({ amount: '', category: 'Food', description: '', date: '' })
    setShowAddExpense(false)
    setStatusMsg('Expense added successfully')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  const handleUpdateExpense = () => {
    if (!editingExpense || !expenseForm.amount || !expenseForm.description || !expenseForm.date) return
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === editingExpense.id
          ? { ...e, amount: parseFloat(expenseForm.amount), category: expenseForm.category, description: expenseForm.description, date: expenseForm.date }
          : e
      )
    )
    setEditingExpense(null)
    setExpenseForm({ amount: '', category: 'Food', description: '', date: '' })
    setStatusMsg('Expense updated successfully')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id))
    setStatusMsg('Expense deleted')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  // --- Income CRUD ---
  const handleAddIncome = () => {
    if (!incomeForm.amount || !incomeForm.source || !incomeForm.date) return
    const newInc: Income = {
      id: genId(),
      amount: parseFloat(incomeForm.amount),
      source: incomeForm.source,
      category: incomeForm.category,
      date: incomeForm.date,
    }
    setIncomes((prev) => [...prev, newInc])
    setIncomeForm({ amount: '', source: '', category: 'Freelance', date: '' })
    setShowAddIncome(false)
    setStatusMsg('Income added successfully')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  const handleUpdateIncome = () => {
    if (!editingIncome || !incomeForm.amount || !incomeForm.source || !incomeForm.date) return
    setIncomes((prev) =>
      prev.map((i) =>
        i.id === editingIncome.id
          ? { ...i, amount: parseFloat(incomeForm.amount), source: incomeForm.source, category: incomeForm.category, date: incomeForm.date }
          : i
      )
    )
    setEditingIncome(null)
    setIncomeForm({ amount: '', source: '', category: 'Freelance', date: '' })
    setStatusMsg('Income updated successfully')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  const handleDeleteIncome = (id: string) => {
    setIncomes((prev) => prev.filter((i) => i.id !== id))
    setStatusMsg('Income deleted')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  // --- Splits CRUD ---
  const handleAddSplit = () => {
    if (!splitForm.name || !splitForm.totalAmount || !splitForm.memberNames || !splitForm.date) return
    const memberNames = splitForm.memberNames.split(',').map((n) => n.trim()).filter(Boolean)
    const shareEach = parseFloat(splitForm.totalAmount) / (memberNames.length + 1)
    const newSplit: SplitGroup = {
      id: genId(),
      name: splitForm.name,
      totalAmount: parseFloat(splitForm.totalAmount),
      description: splitForm.description,
      date: splitForm.date,
      members: [
        { name: 'You', share: Math.round(shareEach * 100) / 100, paid: true },
        ...memberNames.map((n) => ({ name: n, share: Math.round(shareEach * 100) / 100, paid: false })),
      ],
    }
    setSplits((prev) => [...prev, newSplit])
    setSplitForm({ name: '', totalAmount: '', description: '', date: '', memberNames: '' })
    setShowAddSplit(false)
    setStatusMsg('Split expense created')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  const handleSettleUp = (splitId: string, memberName: string) => {
    setSplits((prev) =>
      prev.map((s) =>
        s.id === splitId
          ? { ...s, members: s.members.map((m) => m.name === memberName ? { ...m, paid: true } : m) }
          : s
      )
    )
    setStatusMsg(`${memberName} settled up`)
    setTimeout(() => setStatusMsg(''), 3000)
  }

  const handleDeleteSplit = (id: string) => {
    setSplits((prev) => prev.filter((s) => s.id !== id))
    setStatusMsg('Split expense deleted')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  // --- Agent: Financial Insights ---
  const fetchInsights = useCallback(async () => {
    setInsightsLoading(true)
    setInsightsError('')
    setActiveAgentId(AGENT_INSIGHTS)
    try {
      const expSummary = spendingByCategory.map((c) => `${c.category}: $${c.spent} of $${c.budget} budget`).join(', ')
      const message = `Analyze my finances. Total spent: $${totalSpent.toFixed(2)}, Total income: $${totalIncome.toFixed(2)}. Spending by category: ${expSummary || 'No expenses yet'}. Provide budgetAlerts, spendingBreakdown, savingsTips, trendAnalysis, overallHealthScore, and healthLabel.`
      const result = await callAIAgent(message, AGENT_INSIGHTS)
      if (result.success) {
        const rawResult = result?.response?.result
        let parsed: any
        if (typeof rawResult === 'string') {
          parsed = parseLLMJson(rawResult)
        } else if (rawResult && typeof rawResult === 'object') {
          parsed = rawResult
        } else {
          parsed = parseLLMJson(result?.response)
        }
        setInsightsData({
          totalSpent: parsed?.totalSpent ?? totalSpent,
          totalIncome: parsed?.totalIncome ?? totalIncome,
          netSavings: parsed?.netSavings ?? (totalIncome - totalSpent),
          budgetAlerts: Array.isArray(parsed?.budgetAlerts) ? parsed.budgetAlerts : [],
          spendingBreakdown: Array.isArray(parsed?.spendingBreakdown) ? parsed.spendingBreakdown : [],
          savingsTips: Array.isArray(parsed?.savingsTips) ? parsed.savingsTips : [],
          trendAnalysis: parsed?.trendAnalysis ?? '',
          overallHealthScore: parsed?.overallHealthScore ?? 0,
          healthLabel: parsed?.healthLabel ?? 'Unknown',
        })
      } else {
        setInsightsError(result?.error ?? 'Failed to fetch insights')
      }
    } catch (err: any) {
      setInsightsError(err?.message ?? 'An error occurred')
    } finally {
      setInsightsLoading(false)
      setActiveAgentId(null)
    }
  }, [totalSpent, totalIncome, spendingByCategory])

  // --- Agent: Gig Finder ---
  const fetchGigs = useCallback(async () => {
    if (!gigSkills.trim()) {
      setGigsError('Please enter at least one skill')
      return
    }
    setGigsLoading(true)
    setGigsError('')
    setActiveAgentId(AGENT_GIGS)
    try {
      const message = `Find freelance gig opportunities for someone with skills: ${gigSkills}. Category preference: ${gigCategory || 'Any'}. Location preference: ${gigLocation}. Return opportunities with title, platform, estimatedPay, category, description, applyUrl, and locationType.`
      const result = await callAIAgent(message, AGENT_GIGS)
      if (result.success) {
        const rawResult = result?.response?.result
        let parsed: any
        if (typeof rawResult === 'string') {
          parsed = parseLLMJson(rawResult)
        } else if (rawResult && typeof rawResult === 'object') {
          parsed = rawResult
        } else {
          parsed = parseLLMJson(result?.response)
        }
        setGigsData({
          opportunities: Array.isArray(parsed?.opportunities) ? parsed.opportunities : [],
          searchSummary: parsed?.searchSummary ?? '',
          totalFound: parsed?.totalFound ?? 0,
          skillsMatched: Array.isArray(parsed?.skillsMatched) ? parsed.skillsMatched : [],
        })
      } else {
        setGigsError(result?.error ?? 'Failed to fetch gigs')
      }
    } catch (err: any) {
      setGigsError(err?.message ?? 'An error occurred')
    } finally {
      setGigsLoading(false)
      setActiveAgentId(null)
    }
  }, [gigSkills, gigCategory, gigLocation])

  // --- Filtered expenses ---
  const filteredExpenses = activeExpenses.filter((e) => {
    const matchSearch = !expenseSearch || e.description.toLowerCase().includes(expenseSearch.toLowerCase()) || e.category.toLowerCase().includes(expenseSearch.toLowerCase())
    const matchCat = !expenseCategoryFilter || e.category === expenseCategoryFilter
    return matchSearch && matchCat
  }).sort((a, b) => b.date.localeCompare(a.date))

  // --- Shared Expenses Computed ---
  const youOwe = activeSplits.reduce((sum, s) => {
    const yourMember = s.members.find((m) => m.name === 'You')
    if (yourMember && !yourMember.paid) return sum + yourMember.share
    return sum
  }, 0)

  const owedToYou = activeSplits.reduce((sum, s) => {
    return sum + s.members.filter((m) => m.name !== 'You' && !m.paid).reduce((ms, m) => ms + m.share, 0)
  }, 0)

  // --- Spending chart data ---
  const pieData = spendingByCategory.map((c) => ({ name: c.category, value: c.spent }))

  // ======== RENDER ========

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <FiLoader className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <FiDollarSign className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground tracking-tight">SmartSpend</h1>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Finance Tracker</p>
              </div>
            </div>
            <button className="lg:hidden text-muted-foreground hover:text-foreground" onClick={() => setSidebarOpen(false)}>
              <FiX className="w-5 h-5" />
            </button>
          </div>

          <Separator className="bg-border" />

          <nav className="flex-1 p-4 space-y-1">
            <NavItem icon={<FiHome className="w-4 h-4" />} label="Dashboard" active={activeNav === 'dashboard'} onClick={() => { setActiveNav('dashboard'); setSidebarOpen(false) }} />
            <NavItem icon={<FiCreditCard className="w-4 h-4" />} label="Expenses" active={activeNav === 'expenses'} onClick={() => { setActiveNav('expenses'); setSidebarOpen(false) }} />
            <NavItem icon={<FiTrendingUp className="w-4 h-4" />} label="Income" active={activeNav === 'income'} onClick={() => { setActiveNav('income'); setSidebarOpen(false) }} />
            <NavItem icon={<FiUsers className="w-4 h-4" />} label="Shared Expenses" active={activeNav === 'shared'} onClick={() => { setActiveNav('shared'); setSidebarOpen(false) }} />
            <NavItem icon={<FiBriefcase className="w-4 h-4" />} label="Opportunities" active={activeNav === 'opportunities'} onClick={() => { setActiveNav('opportunities'); setSidebarOpen(false) }} />
          </nav>

          <Separator className="bg-border" />

          {/* Agent Status */}
          <div className="p-4">
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-3">AI Agents</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === AGENT_INSIGHTS ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                <span className="text-muted-foreground">Financial Insights</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === AGENT_GIGS ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                <span className="text-muted-foreground">Gig Finder</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-h-screen overflow-y-auto">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border px-4 lg:px-8 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button className="lg:hidden text-muted-foreground hover:text-foreground" onClick={() => setSidebarOpen(true)}>
                <FiMenu className="w-5 h-5" />
              </button>
              <h2 className="text-lg font-semibold text-foreground capitalize">{activeNav === 'shared' ? 'Shared Expenses' : activeNav}</h2>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-muted-foreground">Sample Data</span>
                <button
                  onClick={() => setSampleMode(!sampleMode)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${sampleMode ? 'bg-emerald-500' : 'bg-muted'}`}
                >
                  <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${sampleMode ? 'translate-x-4.5' : 'translate-x-1'}`} style={{ transform: sampleMode ? 'translateX(18px)' : 'translateX(4px)' }} />
                </button>
              </label>
            </div>
          </header>

          {/* Status Message */}
          {statusMsg && (
            <div className="mx-4 lg:mx-8 mt-3">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
                <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{statusMsg}</span>
              </div>
            </div>
          )}

          <div className="p-4 lg:p-8">
            {/* ============ DASHBOARD ============ */}
            {activeNav === 'dashboard' && (
              <div className="space-y-6">
                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard icon={<FiCreditCard className="w-5 h-5 text-red-400" />} label="Total Spent" value={formatCurrency(totalSpent)} trend={totalSpent > 0 ? 'This month' : undefined} trendUp={false} />
                  <StatCard icon={<FiTarget className="w-5 h-5 text-emerald-400" />} label="Budget Remaining" value={formatCurrency(Math.max(0, budgetRemaining))} trend={budgetRemaining > 0 ? `${Math.round((budgetRemaining / totalBudget) * 100)}% left` : 'Over budget'} trendUp={budgetRemaining > 0} />
                  <StatCard icon={<FiTrendingUp className="w-5 h-5 text-blue-400" />} label="Monthly Income" value={formatCurrency(totalIncome)} trend={totalIncome > 0 ? 'Active' : undefined} trendUp={true} />
                  <StatCard icon={<FiDollarSign className="w-5 h-5 text-emerald-400" />} label="Net Balance" value={formatCurrency(totalIncome - totalSpent)} trend={totalIncome - totalSpent >= 0 ? 'Positive' : 'Negative'} trendUp={totalIncome - totalSpent >= 0} />
                </div>

                {/* Two Column Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Recent Expenses */}
                  <Card className="bg-card border-border shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <FiCreditCard className="w-4 h-4 text-muted-foreground" />
                        Recent Expenses
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {recentExpenses.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <FiCreditCard className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No expenses yet. Add your first expense to get started.</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {recentExpenses.map((e) => (
                            <div key={e.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: getCategoryColor(e.category) + '20' }}>
                                  <FiTag className="w-3.5 h-3.5" style={{ color: getCategoryColor(e.category) }} />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-foreground">{e.description}</p>
                                  <p className="text-xs text-muted-foreground">{formatDate(e.date)}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold text-foreground">{formatCurrency(e.amount)}</p>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0">{e.category}</Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Budget Utilization */}
                  <Card className="bg-card border-border shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <FiPieChart className="w-4 h-4 text-muted-foreground" />
                        Budget Utilization
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {spendingByCategory.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <FiPieChart className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No budget data. Start tracking expenses to see utilization.</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {spendingByCategory.map((cat) => (
                            <div key={cat.category}>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-sm font-medium text-foreground">{cat.category}</span>
                                <span className="text-xs text-muted-foreground">{formatCurrency(cat.spent)} / {formatCurrency(cat.budget)} ({cat.percentage}%)</span>
                              </div>
                              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                                <div className={`h-full rounded-full transition-all duration-500 ${getProgressColor(cat.percentage)}`} style={{ width: `${Math.min(cat.percentage, 100)}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Spending Chart */}
                {pieData.length > 0 && (
                  <Card className="bg-card border-border shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <FiActivity className="w-4 h-4 text-muted-foreground" />
                        Spending Breakdown
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                                {pieData.map((_, idx) => (
                                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                                ))}
                              </Pie>
                              <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(160, 30%, 9%)', border: '1px solid hsl(160, 22%, 15%)', borderRadius: '8px', color: 'hsl(160, 20%, 95%)' }} formatter={(value: number) => [formatCurrency(value), '']} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex flex-col justify-center space-y-2">
                          {pieData.map((d, idx) => (
                            <div key={d.name} className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                              <span className="text-sm text-foreground flex-1">{d.name}</span>
                              <span className="text-sm font-medium text-foreground">{formatCurrency(d.value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Get Insights */}
                <Card className="bg-card border-border shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <FiZap className="w-4 h-4 text-emerald-400" />
                        AI Financial Insights
                      </CardTitle>
                      <Button onClick={fetchInsights} disabled={insightsLoading} size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                        {insightsLoading ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</> : <><FiZap className="w-4 h-4 mr-2" /> Get Insights</>}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {insightsLoading && (
                      <div className="space-y-4">
                        <Skeleton className="h-20 w-full" />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <Skeleton className="h-16 w-full" />
                          <Skeleton className="h-16 w-full" />
                          <Skeleton className="h-16 w-full" />
                        </div>
                        <Skeleton className="h-32 w-full" />
                      </div>
                    )}

                    {insightsError && (
                      <div className="flex items-center gap-2 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                        <FiAlertTriangle className="w-4 h-4 flex-shrink-0" />
                        <span>{insightsError}</span>
                        <Button variant="outline" size="sm" onClick={fetchInsights} className="ml-auto text-xs">
                          <FiRefreshCw className="w-3 h-3 mr-1" /> Retry
                        </Button>
                      </div>
                    )}

                    {insightsData && !insightsLoading && (
                      <div className="space-y-6">
                        {/* Health Score */}
                        <div className="flex items-center gap-6 p-4 rounded-lg bg-secondary/50 border border-border">
                          <div className="text-center">
                            <div className="text-4xl font-bold text-emerald-400">{insightsData.overallHealthScore}</div>
                            <div className="text-xs text-muted-foreground mt-1">Health Score</div>
                          </div>
                          <Separator orientation="vertical" className="h-12 bg-border" />
                          <div>
                            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 mb-2">{insightsData.healthLabel}</Badge>
                            <p className="text-sm text-muted-foreground">Net Savings: {formatCurrency(insightsData.netSavings)}</p>
                          </div>
                        </div>

                        {/* Budget Alerts */}
                        {Array.isArray(insightsData.budgetAlerts) && insightsData.budgetAlerts.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <FiAlertTriangle className="w-4 h-4 text-yellow-400" /> Budget Alerts
                            </h4>
                            <div className="space-y-2">
                              {insightsData.budgetAlerts.map((alert, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
                                  <div className="flex items-center gap-3">
                                    <Badge variant="outline" className={`text-xs ${(alert?.percentage ?? 0) > 90 ? 'border-red-500/50 text-red-400' : (alert?.percentage ?? 0) > 60 ? 'border-yellow-500/50 text-yellow-400' : 'border-emerald-500/50 text-emerald-400'}`}>
                                      {alert?.status ?? 'Unknown'}
                                    </Badge>
                                    <span className="text-sm font-medium text-foreground">{alert?.category ?? 'N/A'}</span>
                                  </div>
                                  <span className="text-sm text-muted-foreground">
                                    {formatCurrency(alert?.spent ?? 0)} / {formatCurrency(alert?.budget ?? 0)} ({alert?.percentage ?? 0}%)
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Savings Tips */}
                        {Array.isArray(insightsData.savingsTips) && insightsData.savingsTips.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <FiCheckCircle className="w-4 h-4 text-emerald-400" /> Savings Tips
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {insightsData.savingsTips.map((tip, idx) => (
                                <div key={idx} className="p-4 rounded-lg bg-emerald-500/5 border border-emerald-500/15">
                                  <p className="text-sm text-foreground mb-1">{tip?.tip ?? ''}</p>
                                  {tip?.potentialSaving && (
                                    <p className="text-xs text-emerald-400 font-medium">Potential saving: {tip.potentialSaving}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Trend Analysis */}
                        {insightsData.trendAnalysis && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <FiTrendingUp className="w-4 h-4 text-blue-400" /> Trend Analysis
                            </h4>
                            <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                              {renderMarkdown(insightsData.trendAnalysis)}
                            </div>
                          </div>
                        )}

                        {/* Spending Breakdown from Agent */}
                        {Array.isArray(insightsData.spendingBreakdown) && insightsData.spendingBreakdown.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <FiPieChart className="w-4 h-4 text-purple-400" /> Spending Breakdown (AI Analysis)
                            </h4>
                            <div className="h-48">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={insightsData.spendingBreakdown}>
                                  <XAxis dataKey="category" tick={{ fill: 'hsl(160, 15%, 60%)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                  <YAxis tick={{ fill: 'hsl(160, 15%, 60%)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                  <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(160, 30%, 9%)', border: '1px solid hsl(160, 22%, 15%)', borderRadius: '8px', color: 'hsl(160, 20%, 95%)' }} formatter={(value: number) => [formatCurrency(value), 'Amount']} />
                                  <Bar dataKey="amount" fill="hsl(160, 70%, 40%)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {!insightsData && !insightsLoading && !insightsError && (
                      <div className="text-center py-8 text-muted-foreground">
                        <FiZap className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Click "Get Insights" to analyze your spending with AI.</p>
                        <p className="text-xs mt-1">Add expenses and income first for better results.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ============ EXPENSES ============ */}
            {activeNav === 'expenses' && (
              <div className="space-y-6">
                {/* Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <div className="relative flex-1 w-full sm:max-w-sm">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search expenses..."
                      value={expenseSearch}
                      onChange={(e) => setExpenseSearch(e.target.value)}
                      className="pl-9 bg-card border-border"
                    />
                  </div>
                  <SimpleSelect
                    value={expenseCategoryFilter}
                    onChange={setExpenseCategoryFilter}
                    options={EXPENSE_CATEGORIES}
                    placeholder="All Categories"
                    className="w-full sm:w-auto"
                  />
                  <Button onClick={() => { setExpenseForm({ amount: '', category: 'Food', description: '', date: '' }); setShowAddExpense(true) }} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0 w-full sm:w-auto">
                    <FiPlus className="w-4 h-4 mr-2" /> Add Expense
                  </Button>
                </div>

                {/* Expense List */}
                <Card className="bg-card border-border shadow-md">
                  <CardContent className="p-0">
                    {filteredExpenses.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <FiCreditCard className="w-10 h-10 mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-medium">No expenses found</p>
                        <p className="text-xs mt-1">Add your first expense to start tracking.</p>
                      </div>
                    ) : (
                      <ScrollArea className="max-h-[600px]">
                        <div className="divide-y divide-border">
                          {filteredExpenses.map((e) => (
                            <div key={e.id} className="flex items-center justify-between px-6 py-4 hover:bg-secondary/30 transition-colors">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: getCategoryColor(e.category) + '20' }}>
                                  <FiTag className="w-4 h-4" style={{ color: getCategoryColor(e.category) }} />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-foreground">{e.description}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-xs text-muted-foreground">{formatDate(e.date)}</span>
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0" style={{ borderColor: getCategoryColor(e.category) + '50', color: getCategoryColor(e.category) }}>
                                      {e.category}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-base font-semibold text-foreground">{formatCurrency(e.amount)}</span>
                                <button
                                  onClick={() => {
                                    setEditingExpense(e)
                                    setExpenseForm({ amount: e.amount.toString(), category: e.category, description: e.description, date: e.date })
                                  }}
                                  className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                                >
                                  <FiEdit2 className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => handleDeleteExpense(e.id)} className="p-1.5 rounded-md hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors">
                                  <FiTrash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ============ INCOME ============ */}
            {activeNav === 'income' && (
              <div className="space-y-6">
                {/* Income Stat */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard icon={<FiTrendingUp className="w-5 h-5 text-emerald-400" />} label="Total Income" value={formatCurrency(totalIncome)} trend="This month" trendUp={true} />
                  <StatCard icon={<FiDollarSign className="w-5 h-5 text-blue-400" />} label="Freelance Income" value={formatCurrency(activeIncomes.filter((i) => i.category === 'Freelance').reduce((s, i) => s + i.amount, 0))} />
                  <StatCard icon={<FiActivity className="w-5 h-5 text-purple-400" />} label="Income Sources" value={String(activeIncomes.length)} />
                </div>

                {/* Add Income Button */}
                <div className="flex justify-end">
                  <Button onClick={() => { setIncomeForm({ amount: '', source: '', category: 'Freelance', date: '' }); setShowAddIncome(true) }} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                    <FiPlus className="w-4 h-4 mr-2" /> Add Income
                  </Button>
                </div>

                {/* Income List */}
                <Card className="bg-card border-border shadow-md">
                  <CardContent className="p-0">
                    {activeIncomes.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <FiTrendingUp className="w-10 h-10 mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-medium">No income entries yet</p>
                        <p className="text-xs mt-1">Track your income from freelancing, part-time work, and more.</p>
                      </div>
                    ) : (
                      <ScrollArea className="max-h-[600px]">
                        <div className="divide-y divide-border">
                          {[...activeIncomes].sort((a, b) => b.date.localeCompare(a.date)).map((inc) => (
                            <div key={inc.id} className="flex items-center justify-between px-6 py-4 hover:bg-secondary/30 transition-colors">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                                  <FiArrowUpRight className="w-4 h-4 text-emerald-400" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-foreground">{inc.source}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-xs text-muted-foreground">{formatDate(inc.date)}</span>
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-400">{inc.category}</Badge>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-base font-semibold text-emerald-400">+{formatCurrency(inc.amount)}</span>
                                <button
                                  onClick={() => {
                                    setEditingIncome(inc)
                                    setIncomeForm({ amount: inc.amount.toString(), source: inc.source, category: inc.category, date: inc.date })
                                  }}
                                  className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                                >
                                  <FiEdit2 className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => handleDeleteIncome(inc.id)} className="p-1.5 rounded-md hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors">
                                  <FiTrash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ============ SHARED EXPENSES ============ */}
            {activeNav === 'shared' && (
              <div className="space-y-6">
                {/* Balance Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Card className="bg-card border-border shadow-md">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-red-500/15">
                          <FiArrowDownRight className="w-5 h-5 text-red-400" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">You Owe</p>
                          <p className="text-2xl font-bold text-red-400">{formatCurrency(youOwe)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border-border shadow-md">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-emerald-500/15">
                          <FiArrowUpRight className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Owed to You</p>
                          <p className="text-2xl font-bold text-emerald-400">{formatCurrency(owedToYou)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Add Split Button */}
                <div className="flex justify-end">
                  <Button onClick={() => { setSplitForm({ name: '', totalAmount: '', description: '', date: '', memberNames: '' }); setShowAddSplit(true) }} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                    <FiPlus className="w-4 h-4 mr-2" /> Create Split
                  </Button>
                </div>

                {/* Split Groups */}
                {activeSplits.length === 0 ? (
                  <Card className="bg-card border-border shadow-md">
                    <CardContent className="p-6">
                      <div className="text-center py-8 text-muted-foreground">
                        <FiUsers className="w-10 h-10 mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-medium">No shared expenses yet</p>
                        <p className="text-xs mt-1">Split expenses with friends and track who owes what.</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeSplits.map((split) => (
                      <Card key={split.id} className="bg-card border-border shadow-md">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-semibold">{split.name}</CardTitle>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">{formatCurrency(split.totalAmount)}</Badge>
                              <button onClick={() => handleDeleteSplit(split.id)} className="p-1 rounded-md hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors">
                                <FiTrash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground">{split.description} -- {formatDate(split.date)}</p>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {Array.isArray(split.members) && split.members.map((m, idx) => (
                              <div key={idx} className="flex items-center justify-between py-1.5">
                                <div className="flex items-center gap-2">
                                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${m.paid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                                    {m.name.charAt(0).toUpperCase()}
                                  </div>
                                  <span className="text-sm text-foreground">{m.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-foreground">{formatCurrency(m.share)}</span>
                                  {m.paid ? (
                                    <Badge className="bg-emerald-500/15 text-emerald-400 border-0 text-[10px]">Paid</Badge>
                                  ) : (
                                    <Button variant="outline" size="sm" onClick={() => handleSettleUp(split.id, m.name)} className="text-[10px] h-6 px-2 border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10">
                                      Settle Up
                                    </Button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============ OPPORTUNITIES ============ */}
            {activeNav === 'opportunities' && (
              <div className="space-y-6">
                {/* Gig Search Form */}
                <Card className="bg-card border-border shadow-md">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <FiBriefcase className="w-4 h-4 text-emerald-400" />
                      Find Freelance Opportunities
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Skills Input */}
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">Your Skills (comma-separated)</Label>
                      <Input
                        placeholder="e.g., React, Python, Graphic Design, Writing..."
                        value={gigSkills}
                        onChange={(e) => setGigSkills(e.target.value)}
                        className="bg-secondary border-border"
                      />
                    </div>

                    {/* Category Chips */}
                    <div>
                      <Label className="text-xs text-muted-foreground mb-2 block">Category Filter</Label>
                      <div className="flex flex-wrap gap-2">
                        {GIG_CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setGigCategory(gigCategory === cat ? '' : cat)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${gigCategory === cat ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-secondary border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'}`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Location Toggle */}
                    <div>
                      <Label className="text-xs text-muted-foreground mb-2 block">Location Preference</Label>
                      <div className="flex gap-2">
                        {['Remote', 'Local', 'Both'].map((loc) => (
                          <button
                            key={loc}
                            onClick={() => setGigLocation(loc)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${gigLocation === loc ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-secondary border-border text-muted-foreground hover:text-foreground'}`}
                          >
                            <div className="flex items-center gap-1.5">
                              <FiMapPin className="w-3 h-3" />
                              {loc}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Search Button */}
                    <Button onClick={fetchGigs} disabled={gigsLoading || !gigSkills.trim()} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                      {gigsLoading ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Searching...</> : <><FiSearch className="w-4 h-4 mr-2" /> Find Gigs</>}
                    </Button>
                  </CardContent>
                </Card>

                {/* Gigs Error */}
                {gigsError && (
                  <div className="flex items-center gap-2 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                    <FiAlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{gigsError}</span>
                    <Button variant="outline" size="sm" onClick={fetchGigs} className="ml-auto text-xs">
                      <FiRefreshCw className="w-3 h-3 mr-1" /> Retry
                    </Button>
                  </div>
                )}

                {/* Loading Skeletons */}
                {gigsLoading && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((n) => (
                      <Card key={n} className="bg-card border-border shadow-md">
                        <CardContent className="p-6 space-y-3">
                          <Skeleton className="h-5 w-3/4" />
                          <Skeleton className="h-4 w-1/2" />
                          <Skeleton className="h-16 w-full" />
                          <div className="flex gap-2">
                            <Skeleton className="h-6 w-16" />
                            <Skeleton className="h-6 w-20" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Gig Results */}
                {gigsData && !gigsLoading && (
                  <div className="space-y-4">
                    {/* Summary */}
                    {gigsData.searchSummary && (
                      <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-foreground">Search Results</span>
                          <Badge variant="outline" className="text-xs">{gigsData.totalFound} found</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{gigsData.searchSummary}</p>
                        {Array.isArray(gigsData.skillsMatched) && gigsData.skillsMatched.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {gigsData.skillsMatched.map((skill, idx) => (
                              <Badge key={idx} className="bg-emerald-500/15 text-emerald-400 border-0 text-[10px]">{skill}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Opportunity Cards */}
                    {Array.isArray(gigsData.opportunities) && gigsData.opportunities.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {gigsData.opportunities.map((gig, idx) => (
                          <Card key={idx} className="bg-card border-border shadow-md hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                  <h3 className="text-sm font-semibold text-foreground mb-1">{gig?.title ?? 'Untitled Opportunity'}</h3>
                                  <p className="text-xs text-muted-foreground">{gig?.platform ?? 'Unknown Platform'}</p>
                                </div>
                                <Badge className="bg-emerald-500/15 text-emerald-400 border-0 text-xs flex-shrink-0 ml-2">
                                  {gig?.estimatedPay ?? 'N/A'}
                                </Badge>
                              </div>

                              <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{gig?.description ?? ''}</p>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-[10px]">{gig?.category ?? 'General'}</Badge>
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <FiMapPin className="w-3 h-3" />
                                    {gig?.locationType ?? 'Remote'}
                                  </div>
                                </div>
                                {gig?.applyUrl && (
                                  <a href={gig.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 font-medium transition-colors">
                                    Apply <FiExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <FiBriefcase className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No opportunities found matching your criteria.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Empty State */}
                {!gigsData && !gigsLoading && !gigsError && (
                  <div className="text-center py-12 text-muted-foreground">
                    <FiBriefcase className="w-12 h-12 mx-auto mb-3 opacity-40" />
                    <p className="text-base font-medium">Discover Freelance Opportunities</p>
                    <p className="text-sm mt-1 max-w-md mx-auto">Enter your skills and preferences above, then click "Find Gigs" to discover matching freelance opportunities powered by AI.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* ============ MODALS ============ */}

        {/* Add Expense Dialog */}
        <Dialog open={showAddExpense} onOpenChange={setShowAddExpense}>
          <DialogContent className="bg-card border-border text-foreground">
            <DialogHeader>
              <DialogTitle>Add Expense</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Amount *</Label>
                <Input type="number" step="0.01" placeholder="0.00" value={expenseForm.amount} onChange={(e) => setExpenseForm((prev) => ({ ...prev, amount: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Category *</Label>
                <SimpleSelect value={expenseForm.category} onChange={(v) => setExpenseForm((prev) => ({ ...prev, category: v }))} options={EXPENSE_CATEGORIES} className="w-full mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Description *</Label>
                <Input placeholder="What was this expense for?" value={expenseForm.description} onChange={(e) => setExpenseForm((prev) => ({ ...prev, description: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Date *</Label>
                <Input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm((prev) => ({ ...prev, date: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={handleAddExpense} disabled={!expenseForm.amount || !expenseForm.description || !expenseForm.date} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                Add Expense
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Expense Dialog */}
        <Dialog open={!!editingExpense} onOpenChange={(open) => { if (!open) setEditingExpense(null) }}>
          <DialogContent className="bg-card border-border text-foreground">
            <DialogHeader>
              <DialogTitle>Edit Expense</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Amount *</Label>
                <Input type="number" step="0.01" value={expenseForm.amount} onChange={(e) => setExpenseForm((prev) => ({ ...prev, amount: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Category *</Label>
                <SimpleSelect value={expenseForm.category} onChange={(v) => setExpenseForm((prev) => ({ ...prev, category: v }))} options={EXPENSE_CATEGORIES} className="w-full mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Description *</Label>
                <Input value={expenseForm.description} onChange={(e) => setExpenseForm((prev) => ({ ...prev, description: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Date *</Label>
                <Input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm((prev) => ({ ...prev, date: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setEditingExpense(null)}>Cancel</Button>
              <Button onClick={handleUpdateExpense} disabled={!expenseForm.amount || !expenseForm.description || !expenseForm.date} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                Update
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Income Dialog */}
        <Dialog open={showAddIncome} onOpenChange={setShowAddIncome}>
          <DialogContent className="bg-card border-border text-foreground">
            <DialogHeader>
              <DialogTitle>Add Income</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Amount *</Label>
                <Input type="number" step="0.01" placeholder="0.00" value={incomeForm.amount} onChange={(e) => setIncomeForm((prev) => ({ ...prev, amount: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Source *</Label>
                <Input placeholder="e.g., Web Development Project" value={incomeForm.source} onChange={(e) => setIncomeForm((prev) => ({ ...prev, source: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Category *</Label>
                <SimpleSelect value={incomeForm.category} onChange={(v) => setIncomeForm((prev) => ({ ...prev, category: v }))} options={INCOME_CATEGORIES} className="w-full mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Date *</Label>
                <Input type="date" value={incomeForm.date} onChange={(e) => setIncomeForm((prev) => ({ ...prev, date: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={handleAddIncome} disabled={!incomeForm.amount || !incomeForm.source || !incomeForm.date} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                Add Income
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Income Dialog */}
        <Dialog open={!!editingIncome} onOpenChange={(open) => { if (!open) setEditingIncome(null) }}>
          <DialogContent className="bg-card border-border text-foreground">
            <DialogHeader>
              <DialogTitle>Edit Income</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Amount *</Label>
                <Input type="number" step="0.01" value={incomeForm.amount} onChange={(e) => setIncomeForm((prev) => ({ ...prev, amount: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Source *</Label>
                <Input value={incomeForm.source} onChange={(e) => setIncomeForm((prev) => ({ ...prev, source: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Category *</Label>
                <SimpleSelect value={incomeForm.category} onChange={(v) => setIncomeForm((prev) => ({ ...prev, category: v }))} options={INCOME_CATEGORIES} className="w-full mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Date *</Label>
                <Input type="date" value={incomeForm.date} onChange={(e) => setIncomeForm((prev) => ({ ...prev, date: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setEditingIncome(null)}>Cancel</Button>
              <Button onClick={handleUpdateIncome} disabled={!incomeForm.amount || !incomeForm.source || !incomeForm.date} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                Update
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Split Dialog */}
        <Dialog open={showAddSplit} onOpenChange={setShowAddSplit}>
          <DialogContent className="bg-card border-border text-foreground">
            <DialogHeader>
              <DialogTitle>Create Split Expense</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Expense Name *</Label>
                <Input placeholder="e.g., Dinner at Mario's" value={splitForm.name} onChange={(e) => setSplitForm((prev) => ({ ...prev, name: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Total Amount *</Label>
                <Input type="number" step="0.01" placeholder="0.00" value={splitForm.totalAmount} onChange={(e) => setSplitForm((prev) => ({ ...prev, totalAmount: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Members (comma-separated, excluding you) *</Label>
                <Input placeholder="e.g., Alex, Jordan, Sam" value={splitForm.memberNames} onChange={(e) => setSplitForm((prev) => ({ ...prev, memberNames: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Description</Label>
                <Input placeholder="What was this for?" value={splitForm.description} onChange={(e) => setSplitForm((prev) => ({ ...prev, description: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Date *</Label>
                <Input type="date" value={splitForm.date} onChange={(e) => setSplitForm((prev) => ({ ...prev, date: e.target.value }))} className="bg-secondary border-border mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={handleAddSplit} disabled={!splitForm.name || !splitForm.totalAmount || !splitForm.memberNames || !splitForm.date} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
                Create Split
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
