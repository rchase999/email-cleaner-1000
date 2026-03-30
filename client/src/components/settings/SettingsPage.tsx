import { useSettingsStore } from '../../stores/settingsStore';
import { Card } from '../common/Card';
import { Select } from '../common/Select';
import { Toggle } from '../common/Toggle';
import { Button } from '../common/Button';
import { RotateCcw } from 'lucide-react';

export function SettingsPage() {
  const { settings, updateAppearance, updatePerformance, updateSafety, resetToDefaults } = useSettingsStore();
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-text-primary">Settings</h1>
      <Card><h2 className="text-base font-semibold text-text-primary mb-4">Appearance</h2><div className="space-y-4">
        <Select label="Theme" options={[{value:'dark',label:'Dark'},{value:'light',label:'Light'},{value:'system',label:'System'}]} value={settings.appearance.theme} onChange={(e) => updateAppearance({theme:e.target.value as any})} />
        <Select label="Accent Color" options={[{value:'cyan',label:'Cyan'},{value:'green',label:'Green'},{value:'blue',label:'Blue'},{value:'purple',label:'Purple'},{value:'orange',label:'Orange'},{value:'red',label:'Red'}]} value={settings.appearance.accentColor} onChange={(e) => updateAppearance({accentColor:e.target.value as any})} />
        <Select label="Font Size" options={[{value:'small',label:'Small'},{value:'medium',label:'Medium'},{value:'large',label:'Large'}]} value={settings.appearance.fontSize} onChange={(e) => updateAppearance({fontSize:e.target.value as any})} />
        <Select label="Date Format" options={[{value:'relative',label:'Relative'},{value:'MM/DD/YYYY',label:'MM/DD/YYYY'},{value:'DD/MM/YYYY',label:'DD/MM/YYYY'},{value:'YYYY-MM-DD',label:'YYYY-MM-DD'}]} value={settings.appearance.dateFormat} onChange={(e) => updateAppearance({dateFormat:e.target.value as any})} />
      </div></Card>
      <Card><h2 className="text-base font-semibold text-text-primary mb-4">Performance</h2><div className="space-y-4">
        <Select label="Scan Batch Size" options={[{value:'100',label:'100'},{value:'250',label:'250'},{value:'500',label:'500 (default)'},{value:'1000',label:'1000'}]} value={String(settings.performance.scanBatchSize)} onChange={(e) => updatePerformance({scanBatchSize:parseInt(e.target.value) as any})} />
        <Select label="Action Batch Size" options={[{value:'50',label:'50'},{value:'100',label:'100'},{value:'200',label:'200 (default)'},{value:'500',label:'500'}]} value={String(settings.performance.actionBatchSize)} onChange={(e) => updatePerformance({actionBatchSize:parseInt(e.target.value) as any})} />
        <Select label="Delay Between Batches" options={[{value:'0',label:'None'},{value:'500',label:'0.5s'},{value:'1000',label:'1s (default)'},{value:'2000',label:'2s'},{value:'5000',label:'5s'}]} value={String(settings.performance.actionDelayMs)} onChange={(e) => updatePerformance({actionDelayMs:parseInt(e.target.value) as any})} />
      </div></Card>
      <Card><h2 className="text-base font-semibold text-text-primary mb-4">Safety</h2><div className="space-y-4">
        <Toggle label="Dry run mode by default" checked={settings.safety.dryRunDefault} onChange={(v) => updateSafety({dryRunDefault:v})} />
        <Toggle label="Require typing DELETE for permanent delete" checked={settings.safety.requireTypingForDelete} onChange={(v) => updateSafety({requireTypingForDelete:v})} />
        <Select label="Undo Timeout" options={[{value:'15',label:'15s'},{value:'30',label:'30s (default)'},{value:'60',label:'60s'},{value:'120',label:'2min'}]} value={String(settings.safety.undoTimeoutSeconds)} onChange={(e) => updateSafety({undoTimeoutSeconds:parseInt(e.target.value) as any})} />
      </div></Card>
      <div className="flex justify-end"><Button variant="ghost" icon={<RotateCcw className="w-4 h-4" />} onClick={resetToDefaults}>Reset to Defaults</Button></div>
    </div>
  );
}
