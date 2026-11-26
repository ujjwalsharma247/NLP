import { useState, type ChangeEvent } from 'react';
import { Download, Upload, RotateCcw, Moon, Sun, Plus, Trash2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { exportToCSV, exportToJSON } from '../store/storage';
import { ConfirmDialog } from '../components/ui/Modal';
import { CATEGORY_LABELS } from '../types';

export default function SettingsPage() {
  const { state, dispatch, loadDemoData, resetData } = useApp();
  const { isDark, setTheme } = useTheme();
  const { success, error: showError, warning } = useToast();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newCategory, setNewCategory] = useState('');

  const updateSetting = <K extends keyof typeof state.settings>(key: K, value: (typeof state.settings)[K]) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: { [key]: value } });
  };

  const handleExportReportsCSV = () => {
    exportToCSV(
      state.reports.map((r) => ({
        id: r.id,
        submittedByName: r.submittedByName,
        submittedByRole: r.submittedByRole,
        originalTranscript: r.originalTranscript,
        normalizedTranscript: r.normalizedTranscript,
        status: r.processingStatus,
        language: r.language,
        workOrderCount: r.linkedWorkOrderIds.length,
        createdAt: r.createdAt,
      })),
      'voice2work_reports.csv',
    );
    success('Exported', 'Reports downloaded as CSV');
  };

  const handleExportWorkOrdersCSV = () => {
    exportToCSV(
      state.workOrders.map((wo) => ({
        id: wo.id,
        reportId: wo.reportId,
        submittedByName: wo.submittedByName,
        submittedByRole: wo.submittedByRole,
        issue: wo.issue,
        location: wo.location,
        department: wo.department,
        category: wo.category,
        priority: wo.priority,
        status: wo.status,
        confidence: wo.confidence,
        assignedTo: wo.assignedTo ?? '',
        duration: wo.duration ?? '',
        createdAt: wo.createdAt,
      })),
      'voice2work_workorders.csv',
    );
    success('Exported', 'Work orders downloaded as CSV');
  };

  const handleExportJSON = () => {
    exportToJSON(state, 'voice2work_data.json');
    success('Exported', 'Full application data downloaded as JSON');
  };

  const handleImportJSON = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (Array.isArray(data.reports) && Array.isArray(data.workOrders)) {
          dispatch({ type: 'LOAD_STATE', payload: data });
          success('Imported', 'Application data imported successfully');
        } else {
          showError('Invalid File', 'JSON file must contain reports and workOrders arrays.');
        }
      } catch {
        showError('Parse Error', 'Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddLocation = () => {
    const val = newLocation.trim();
    if (!val) return;
    if (state.settings.locations.includes(val)) {
      warning('Duplicate', 'This location already exists.');
      return;
    }
    updateSetting('locations', [...state.settings.locations, val]);
    setNewLocation('');
    success('Added', `Location "${val}" added`);
  };

  const handleAddDepartment = () => {
    const val = newDept.trim();
    if (!val) return;
    if (state.settings.departments.includes(val)) {
      warning('Duplicate', 'This department already exists.');
      return;
    }
    updateSetting('departments', [...state.settings.departments, val]);
    setNewDept('');
    success('Added', `Department "${val}" added`);
  };

  const handleAddCategory = () => {
    const val = newCategory.trim().toLowerCase().replace(/\s+/g, '_');
    if (!val) return;
    if (state.settings.categories.includes(val)) {
      warning('Duplicate', 'This category already exists.');
      return;
    }
    updateSetting('categories', [...state.settings.categories, val]);
    setNewCategory('');
    success('Added', `Category "${val}" added`);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Configure appearance, NLP thresholds, departments, categories, campus locations, and data exports.
        </p>
      </div>

      {/* Appearance */}
      <div className="surface-card p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-3">Appearance</h3>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setTheme('light')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
              !isDark
                ? 'bg-[var(--accent-primary)] text-white border-transparent'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sun className="w-4 h-4" /> Warm Ivory (Light)
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
              isDark
                ? 'bg-[var(--accent-primary)] text-[#131917] font-semibold border-transparent'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Moon className="w-4 h-4" /> Deep Forest (Dark)
          </button>
        </div>
      </div>

      {/* NLP Thresholds */}
      <div className="surface-card p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">NLP Thresholds</h3>
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[var(--text-primary)]">Confidence Threshold</label>
              <span className="text-xs font-bold text-[var(--accent-primary)]">{state.settings.confidenceThreshold}%</span>
            </div>
            <input
              type="range" min={30} max={90} step={5} value={state.settings.confidenceThreshold}
              onChange={(e) => updateSetting('confidenceThreshold', Number(e.target.value))}
              className="w-full accent-[#183D35] dark:accent-[#78A891]"
            />
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Work orders below this heuristic confidence are automatically flagged for review.</p>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[var(--text-primary)]">Duplicate Detection Threshold</label>
              <span className="text-xs font-bold text-[var(--accent-primary)]">{state.settings.duplicateThreshold}%</span>
            </div>
            <input
              type="range" min={30} max={100} step={5} value={state.settings.duplicateThreshold}
              onChange={(e) => updateSetting('duplicateThreshold', Number(e.target.value))}
              className="w-full accent-[#183D35] dark:accent-[#78A891]"
            />
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Similarity above this threshold triggers a duplicate warning (Jaccard token similarity).</p>
          </div>
        </div>
      </div>

      {/* Departments */}
      <div className="surface-card p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-3">Departments</h3>
        <div className="flex gap-2 mb-3">
          <input
            value={newDept} onChange={(e) => setNewDept(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddDepartment()}
            placeholder="Add department..."
            className="input flex-1"
          />
          <button onClick={handleAddDepartment} className="btn-primary"><Plus className="w-4 h-4" /></button>
        </div>
        <div className="flex flex-wrap gap-2">
          {state.settings.departments.map((dept) => (
            <div key={dept} className="flex items-center gap-1.5 px-3 py-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-lg text-xs">
              <span className="text-[var(--text-primary)]">{dept}</span>
              <button
                onClick={() => updateSetting('departments', state.settings.departments.filter((d) => d !== dept))}
                className="text-[var(--text-muted)] hover:text-[#C65C55] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="surface-card p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-3">Issue Categories</h3>
        <div className="flex gap-2 mb-3">
          <input
            value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
            placeholder="Add category..."
            className="input flex-1"
          />
          <button onClick={handleAddCategory} className="btn-primary"><Plus className="w-4 h-4" /></button>
        </div>
        <div className="flex flex-wrap gap-2">
          {state.settings.categories.map((cat) => (
            <div key={cat} className="flex items-center gap-1.5 px-3 py-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-lg text-xs">
              <span className="text-[var(--text-primary)]">{CATEGORY_LABELS[cat] ?? cat}</span>
              <button
                onClick={() => updateSetting('categories', state.settings.categories.filter((c) => c !== cat))}
                className="text-[var(--text-muted)] hover:text-[#C65C55] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Campus Locations */}
      <div className="surface-card p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-3">Campus Locations</h3>
        <div className="flex gap-2 mb-3">
          <input
            value={newLocation} onChange={(e) => setNewLocation(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddLocation()}
            placeholder="Add new location..."
            className="input flex-1"
          />
          <button onClick={handleAddLocation} className="btn-primary"><Plus className="w-4 h-4" /></button>
        </div>
        <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
          {state.settings.locations.map((loc) => (
            <div key={loc} className="flex items-center gap-1.5 px-3 py-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-lg text-xs">
              <span className="text-[var(--text-primary)]">{loc}</span>
              <button
                onClick={() => updateSetting('locations', state.settings.locations.filter((l) => l !== loc))}
                className="text-[var(--text-muted)] hover:text-[#C65C55] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Export / Import */}
      <div className="surface-card p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-3">Export & Import</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button onClick={handleExportReportsCSV} className="btn-secondary justify-center text-xs">
            <Download className="w-3.5 h-3.5" /> Export Reports (CSV)
          </button>
          <button onClick={handleExportWorkOrdersCSV} className="btn-secondary justify-center text-xs">
            <Download className="w-3.5 h-3.5" /> Export Work Orders (CSV)
          </button>
          <button onClick={handleExportJSON} className="btn-secondary justify-center text-xs">
            <Download className="w-3.5 h-3.5" /> Export All Data (JSON)
          </button>
          <label className="btn-secondary justify-center text-xs cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Import Data (JSON)
            <input type="file" accept=".json" className="hidden" onChange={handleImportJSON} />
          </label>
        </div>
      </div>

      {/* Demo Data */}
      <div className="surface-card p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-1.5">Demo Data Management</h3>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          Load 10 sample reports and 15 work orders across Yash Raj Ravi, Saurabh Kriplani, Ujjwal Sharma, Ms. Shibna Hussain, and technicians.
        </p>
        <div className="flex gap-3 flex-wrap">
          <button onClick={() => { loadDemoData(); success('Demo Data Loaded', '10 reports and 15 work orders loaded'); }} className="btn-primary text-xs">
            Load Demo Data
          </button>
          <button onClick={() => setShowResetConfirm(true)} className="btn-danger text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset All Data
          </button>
        </div>
        <div className="mt-3 flex items-start gap-2 text-xs text-[#9B6D22] dark:text-[#E5B869]">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <span>Reset clears all reports, work orders, and feedback while preserving settings and user accounts.</span>
        </div>
      </div>

      {/* App Info */}
      <div className="surface-subtle p-5">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-3">Application Info</h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div><p className="text-[var(--text-muted)]">Platform</p><p className="font-medium text-[var(--text-primary)]">Voice2Work v2.0</p></div>
          <div><p className="text-[var(--text-muted)]">Team</p><p className="font-medium text-[var(--text-primary)]">Team Synapse Surge</p></div>
          <div><p className="text-[var(--text-muted)]">Course</p><p className="font-medium text-[var(--text-primary)]">Natural Language Processing Lab (AIP303)</p></div>
          <div><p className="text-[var(--text-muted)]">Institute</p><p className="font-medium text-[var(--text-primary)]">IIIT Kota</p></div>
          <div><p className="text-[var(--text-muted)]">Storage</p><p className="font-medium text-[var(--text-primary)]">Browser localStorage</p></div>
          <div><p className="text-[var(--text-muted)]">Records</p><p className="font-medium text-[var(--text-primary)]">{state.reports.length} reports · {state.workOrders.length} orders</p></div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={() => { resetData(); success('Data Reset', 'All data has been cleared.'); }}
        title="Reset All Data"
        message="This will permanently delete all reports, work orders, and feedback. Are you sure?"
        confirmLabel="Yes, Reset Everything"
        confirmVariant="danger"
      />
    </div>
  );
}
