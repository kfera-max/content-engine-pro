import React, { useState } from 'react';
import type { Schedule, ScheduleTask, PlatformAccount } from '../../../types';
import { PromptCategory } from '../../../types';
import { useAuth } from '../../../contexts/AuthContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { TrashIcon } from '../../icons/TrashIcon';
import { EditIcon } from '../../icons/EditIcon';

const scheduleTaskOptions: { id: ScheduleTask, label: string }[] = [
    { id: 'generate_pillar', label: 'Pillar Content (Blog)' },
    { id: 'generate_social', label: 'Social Media Posts' },
    { id: 'generate_shorts', label: 'Shorts Video Scripts' },
    { id: 'generate_images', label: 'Image Prompts' },
    { id: 'generate_naver', label: 'Naver Knowledge iN Sets' },
    { id: 'publish_all', label: 'Publish Everywhere' },
];

const cronOptions = [
    { value: 'daily', label: 'Daily (at 3:00 AM)' },
    { value: 'weekly', label: 'Weekly (Sunday at 5:00 AM)'},
    { value: 'monthly', label: 'Monthly (1st of month at 2:00 AM)'},
];

const getAccountDetail = (account: PlatformAccount) => {
    switch (account.platform) {
        case 'WordPress': return account.username;
        case 'Blogger': return account.blogId;
        case 'Tistory': return account.blogName;
        case 'Threads': return `App ID: ...${account.appId.slice(-4)}`;
        case 'X': return `API Key: ...${account.apiKey.slice(-4)}`;
        default: return '';
    }
};

const SchedulingTab: React.FC = () => {
    const { currentUser } = useAuth();
    const { schedules, setSchedules, prompts, accounts } = useSettings();
    const currentUserSafe = currentUser!;

    const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
    const [scheduleForm, setScheduleForm] = useState<Omit<Schedule, 'id' | 'userId'>>({
        scheduleName: '',
        cronSchedule: 'daily',
        tasks: [],
        taskParams: { publishingTargets: [], automatedKeywords: '' },
        isActive: true,
        isFullyAutomated: false,
    });
    
    const resetScheduleForm = () => {
        setEditingSchedule(null);
        setScheduleForm({
          scheduleName: '', cronSchedule: 'daily', tasks: [], 
          taskParams: { 
            publishingTargets: [], 
            automatedKeywords: '',
            blogPromptId: '', socialPromptId: '', shortsPromptId: '', imagePromptId: '', naverPromptId: '',
          }, 
          isActive: true, 
          isFullyAutomated: false,
        });
    };

    const handleScheduleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const isCheckbox = type === 'checkbox';
        setScheduleForm(prev => ({...prev, [name]: isCheckbox ? (e.target as HTMLInputElement).checked : value}));
    };
    
    const handleScheduleParamsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setScheduleForm(prev => ({
            ...prev,
            taskParams: { ...prev.taskParams, [name]: value }
        }));
    };

    const handlePublishTargetToggle = (accountId: string) => {
        setScheduleForm(prev => {
            const currentTargets = prev.taskParams.publishingTargets || [];
            const newTargets = currentTargets.includes(accountId)
                ? currentTargets.filter(id => id !== accountId)
                : [...currentTargets, accountId];
            return { ...prev, taskParams: { ...prev.taskParams, publishingTargets: newTargets }};
        });
    };

    const handleScheduleTaskToggle = (task: ScheduleTask) => {
        setScheduleForm(prev => ({ ...prev, tasks: prev.tasks.includes(task) ? prev.tasks.filter(t => t !== task) : [...prev.tasks, task] }));
    };

    const handleScheduleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingSchedule) {
            setSchedules(schedules.map(s => s.id === editingSchedule.id ? { ...s, ...scheduleForm } : s));
        } else {
            const newSchedule: Schedule = { id: `sched-${Date.now()}`, userId: currentUserSafe.id, ...scheduleForm };
            setSchedules([...schedules, newSchedule]);
        }
        resetScheduleForm();
    };

    const handleEditSchedule = (schedule: Schedule) => {
        setEditingSchedule(schedule);
        setScheduleForm({
          ...schedule,
          taskParams: {
              ...schedule.taskParams,
              publishingTargets: schedule.taskParams.publishingTargets || [],
              automatedKeywords: schedule.taskParams.automatedKeywords || '',
              blogPromptId: schedule.taskParams.blogPromptId || '',
              socialPromptId: schedule.taskParams.socialPromptId || '',
              shortsPromptId: schedule.taskParams.shortsPromptId || '',
              imagePromptId: schedule.taskParams.imagePromptId || '',
              naverPromptId: schedule.taskParams.naverPromptId || '',
          }
        });
    };

    const handleDeleteSchedule = (id: string) => {
        setSchedules(schedules.filter(s => s.id !== id));
    };

    const toggleScheduleActive = (schedule: Schedule) => {
        setSchedules(schedules.map(s => s.id === schedule.id ? {...s, isActive: !s.isActive} : s));
    };

    const renderPromptSelector = (label: string, name: string, category: PromptCategory, value: string | undefined, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void) => {
        const categoryPrompts = prompts.filter(p => p.category === category);
        return (
          <div>
            <label className="text-sm font-medium text-muted-foreground block mb-1">{label}</label>
            <select name={name} value={value || ''} onChange={onChange} className="w-full bg-secondary border-border rounded-md px-3 py-2 text-sm">
              <option value="">Use System Default</option>
              {categoryPrompts.map(p => <option key={p.id} value={p.id}>{p.description}</option>)}
            </select>
          </div>
        );
    };

    return (
        <section>
            <h3 className="text-lg font-semibold mb-3 text-foreground">Scheduling Management</h3>
            <div className="lg:flex lg:space-x-6">
                <div className="lg:w-1/3 bg-card rounded-lg p-4 mb-6 lg:mb-0">
                    <h4 className="font-semibold mb-3">{editingSchedule ? 'Edit Schedule' : 'Create New Schedule'}</h4>
                    <form onSubmit={handleScheduleSubmit} className="space-y-4">
                        <input name="scheduleName" value={scheduleForm.scheduleName} onChange={handleScheduleFormChange} placeholder="Schedule Name (e.g., Daily IT News)" className="w-full bg-secondary border-border rounded-md px-3 py-2" required />
                        <select name="cronSchedule" value={scheduleForm.cronSchedule} onChange={handleScheduleFormChange} className="w-full bg-secondary border-border rounded-md px-3 py-2">
                            {cronOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                        <div>
                            <p className="text-sm text-muted-foreground mb-2">Tasks to run:</p>
                            <div className="space-y-2">
                                {scheduleTaskOptions.map(task => (
                                    <label key={task.id} className="flex items-center space-x-2 cursor-pointer">
                                        <input type="checkbox" checked={scheduleForm.tasks.includes(task.id)} onChange={() => handleScheduleTaskToggle(task.id)} className="form-checkbox bg-secondary border-border text-primary focus:ring-primary" />
                                        <span>{task.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="border-t border-border pt-4 space-y-3">
                            <h5 className="text-md font-semibold text-foreground">Prompt Overrides</h5>
                            {renderPromptSelector("Blog Post Style", "blogPromptId", PromptCategory.BLOG, scheduleForm.taskParams.blogPromptId, handleScheduleParamsChange)}
                            {renderPromptSelector("Social Media Style", "socialPromptId", PromptCategory.SOCIAL, scheduleForm.taskParams.socialPromptId, handleScheduleParamsChange)}
                            {renderPromptSelector("Shorts Script Style", "shortsPromptId", PromptCategory.SHORTS, scheduleForm.taskParams.shortsPromptId, handleScheduleParamsChange)}
                            {renderPromptSelector("Image Prompt Style", "imagePromptId", PromptCategory.IMAGE, scheduleForm.taskParams.imagePromptId, handleScheduleParamsChange)}
                            {renderPromptSelector("Naver Knowledge iN Style", "naverPromptId", PromptCategory.NAVER, scheduleForm.taskParams.naverPromptId, handleScheduleParamsChange)}
                        </div>
                        {scheduleForm.tasks.includes('publish_all') && (
                            <div className="border-t border-border pt-4">
                                <p className="text-sm font-medium text-muted-foreground mb-2">Publishing Targets</p>
                                <div className="space-y-2 max-h-32 overflow-y-auto bg-card/50 p-2 rounded-md border border-border">
                                    {accounts.length > 0 ? accounts.map(account => (
                                        <label key={account.id} className="flex items-center space-x-3 cursor-pointer p-1 rounded hover:bg-secondary">
                                            <input type="checkbox" checked={scheduleForm.taskParams.publishingTargets?.includes(account.id) || false} onChange={() => handlePublishTargetToggle(account.id)} className="form-checkbox h-4 w-4 bg-secondary border-border text-primary focus:ring-primary" />
                                            <span className="text-sm">{account.platform} - <span className="text-muted-foreground">{getAccountDetail(account)}</span></span>
                                        </label>
                                    )) : <p className="text-xs text-muted-foreground text-center py-4">No platform accounts configured.</p>}
                                </div>
                            </div>
                        )}
                        <div className="border-t border-border pt-4">
                            <label className="flex items-center justify-between cursor-pointer">
                                <div>
                                    <span className="font-semibold text-yellow-300">Enable Fully Automated Posting</span>
                                    <p className="text-xs text-muted-foreground">If enabled, this schedule will run entirely on its own.</p>
                                </div>
                                <input type="checkbox" name="isFullyAutomated" checked={scheduleForm.isFullyAutomated} onChange={handleScheduleFormChange} className="form-checkbox h-5 w-5 bg-secondary border-border text-yellow-500 focus:ring-yellow-500" />
                            </label>
                        </div>
                        {scheduleForm.isFullyAutomated && (
                            <div className="pt-2">
                                <label className="text-sm font-medium text-muted-foreground block mb-1">Target Keywords (Optional)</label>
                                <input name="automatedKeywords" value={scheduleForm.taskParams.automatedKeywords || ''} onChange={handleScheduleParamsChange} placeholder="e.g., AI, marketing, SEO" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
                                <p className="text-xs text-muted-foreground mt-1">Leave blank to use popular topics. Otherwise, provide comma-separated keywords.</p>
                            </div>
                        )}
                        <div className="flex space-x-2 pt-2">
                            <button type="submit" className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-primary hover:bg-primary/90 rounded-md font-semibold">{editingSchedule ? 'Update' : 'Create'}</button>
                            {editingSchedule && <button type="button" onClick={resetScheduleForm} className="px-4 py-2 bg-secondary hover:bg-muted rounded-md">Cancel</button>}
                        </div>
                    </form>
                </div>
                <div className="lg:w-2/3 bg-card rounded-lg p-4">
                    <h4 className="font-semibold mb-3">Your Schedules</h4>
                    <div className="space-y-2">
                        {schedules.map(s => (
                            <div key={s.id} className={`flex items-center justify-between p-2 rounded-md ${s.isFullyAutomated ? 'bg-yellow-900/50 border border-yellow-800' : 'bg-secondary'}`}>
                                <div className="flex items-center">
                                    <button onClick={() => toggleScheduleActive(s)} className={`mr-3 w-10 h-5 flex items-center rounded-full transition-colors ${s.isActive ? 'bg-success justify-end' : 'bg-secondary justify-start'}`}>
                                        <span className="h-4 w-4 bg-white rounded-full mx-0.5" />
                                    </button>
                                    <div>
                                        <span className="font-semibold">{s.scheduleName}</span>
                                        {s.isFullyAutomated && <span className="ml-2 text-xs font-bold text-yellow-300">(AUTOMATED)</span>}
                                        <span className="text-muted-foreground ml-2 text-sm">({s.cronSchedule}, {s.tasks.length} tasks)</span>
                                    </div>
                                </div>
                                <div className="space-x-2">
                                    <button onClick={() => handleEditSchedule(s)} className="p-1 text-muted-foreground hover:text-foreground"><EditIcon className="h-4 w-4"/></button>
                                    <button onClick={() => handleDeleteSchedule(s.id)} className="p-1 text-muted-foreground hover:text-destructive"><TrashIcon className="h-4 w-4"/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default SchedulingTab;
