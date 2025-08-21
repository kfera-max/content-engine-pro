import React, { useState, useEffect } from 'react';
import { useSettings } from '../../../contexts/SettingsContext';
import type { AiConsultantFixedInfo } from '../../../types';
import { TrashIcon } from '../../icons/TrashIcon';
import { PlusIcon } from '../../icons/PlusIcon';

const AiConsultantSettingsTab: React.FC = () => {
    const { systemConfig, setSystemConfig } = useSettings();
    const [formState, setFormState] = useState({
        fixedInfo: systemConfig.aiConsultantFixedInfo,
        basePrompt: systemConfig.aiConsultantSystemPrompt
    });

    useEffect(() => {
        setFormState({
            fixedInfo: systemConfig.aiConsultantFixedInfo,
            basePrompt: systemConfig.aiConsultantSystemPrompt
        });
    }, [systemConfig]);

    const handleSaveAll = () => {
        setSystemConfig({ 
            ...systemConfig, 
            aiConsultantFixedInfo: formState.fixedInfo,
            aiConsultantSystemPrompt: formState.basePrompt
        });
        // Optionally show a success message
        alert("AI Consultant settings saved!");
    };

    const handleInfoChange = (e: React.ChangeEvent<HTMLInputElement>, section?: keyof AiConsultantFixedInfo, index?: number, field?: string) => {
        const { name, value } = e.target;
        if (section === 'hours') {
            setFormState(prev => ({ ...prev, fixedInfo: { ...prev.fixedInfo, hours: { ...prev.fixedInfo.hours, [name]: value } } }));
        } else if (section === 'doctors' && index !== undefined && field) {
            const newDoctors = [...formState.fixedInfo.doctors];
            newDoctors[index] = { ...newDoctors[index], [field]: value };
            setFormState(prev => ({ ...prev, fixedInfo: { ...prev.fixedInfo, doctors: newDoctors } }));
        } else {
            setFormState(prev => ({ ...prev, fixedInfo: { ...prev.fixedInfo, [name]: value } }));
        }
    };
    
    const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setFormState(prev => ({ ...prev, basePrompt: e.target.value }));
    };
    
    const addDoctor = () => {
        setFormState(prev => ({ ...prev, fixedInfo: { ...prev.fixedInfo, doctors: [...prev.fixedInfo.doctors, { name: '', alias: '', specialty: '', philosophy: '' }] } }));
    };

    const removeDoctor = (index: number) => {
        setFormState(prev => ({...prev, fixedInfo: { ...prev.fixedInfo, doctors: prev.fixedInfo.doctors.filter((_, i) => i !== index)}}));
    };

    return (
        <section className="space-y-8">
            <div>
                <h3 className="text-lg font-semibold mb-3 text-yellow-300">AI Consultant Knowledge Base & Persona</h3>
                <p className="text-sm text-muted-foreground mb-4">AI 상담사가 답변의 기준으로 삼는 핵심 정보를 관리합니다. 변경사항은 'Save All Changes' 버튼을 눌러야 시스템에 반영됩니다.</p>
            </div>

            <div className="bg-card rounded-lg p-4">
                 <h4 className="font-semibold text-foreground mb-3">1. Base Persona Prompt</h4>
                 <p className="text-sm text-muted-foreground mb-4">AI의 핵심 정체성, 역할, 말투를 정의합니다. AI의 모든 답변은 이 기본 페르소나를 기반으로 생성됩니다.</p>
                 <textarea
                    value={formState.basePrompt}
                    onChange={handlePromptChange}
                    className="w-full h-48 bg-secondary border-border rounded-md p-3 font-mono text-xs"
                 />
            </div>
            
            <div className="bg-card rounded-lg p-4">
                 <h4 className="font-semibold text-foreground mb-3">2. Fixed Information</h4>
                 <p className="text-sm text-muted-foreground mb-4">병원의 주소, 진료 시간 등 자주 묻는 고정 정보입니다. AI는 이 정보를 최우선으로 사용하여 답변합니다.</p>
                 <div className="space-y-4">
                    <input name="hospitalName" value={formState.fixedInfo.hospitalName} onChange={handleInfoChange} placeholder="Hospital Name" className="w-full bg-secondary border-border rounded-md px-3 py-2"/>
                    <div className="grid grid-cols-2 gap-4">
                        <input name="weekdays" value={formState.fixedInfo.hours.weekdays} onChange={(e) => handleInfoChange(e, 'hours')} placeholder="Weekday Hours" className="bg-secondary border-border rounded-md px-3 py-2"/>
                        <input name="saturday" value={formState.fixedInfo.hours.saturday} onChange={(e) => handleInfoChange(e, 'hours')} placeholder="Saturday Hours" className="bg-secondary border-border rounded-md px-3 py-2"/>
                        <input name="lunch" value={formState.fixedInfo.hours.lunch} onChange={(e) => handleInfoChange(e, 'hours')} placeholder="Lunch Time" className="bg-secondary border-border rounded-md px-3 py-2"/>
                        <input name="closed" value={formState.fixedInfo.hours.closed} onChange={(e) => handleInfoChange(e, 'hours')} placeholder="Closed Days" className="bg-secondary border-border rounded-md px-3 py-2"/>
                    </div>
                     <input name="address" value={formState.fixedInfo.address} onChange={handleInfoChange} placeholder="Address" className="w-full bg-secondary border-border rounded-md px-3 py-2"/>
                     <div className="grid grid-cols-2 gap-4">
                        <input name="parking" value={formState.fixedInfo.parking} onChange={handleInfoChange} placeholder="Parking Info" className="bg-secondary border-border rounded-md px-3 py-2"/>
                        <input name="phone" value={formState.fixedInfo.phone} onChange={handleInfoChange} placeholder="Phone Number" className="bg-secondary border-border rounded-md px-3 py-2"/>
                        <input name="kakaoTalk" value={formState.fixedInfo.kakaoTalk} onChange={handleInfoChange} placeholder="KakaoTalk ID" className="bg-secondary border-border rounded-md px-3 py-2"/>
                     </div>
                     <div className="space-y-3">
                        <h5 className="font-medium text-muted-foreground pt-2">Doctor Profiles</h5>
                        {formState.fixedInfo.doctors.map((doc, index) => (
                            <div key={index} className="bg-card/50 p-3 rounded-md border border-border space-y-2">
                                <div className="flex justify-between items-center">
                                    <p className="text-sm font-semibold">Doctor #{index + 1}</p>
                                    <button onClick={() => removeDoctor(index)} className="text-destructive hover:text-red-300"><TrashIcon className="h-4 w-4"/></button>
                                </div>
                                <input value={doc.name} onChange={(e) => handleInfoChange(e, 'doctors', index, 'name')} placeholder="Name" className="w-full bg-secondary border-border rounded-md px-3 py-2 text-sm"/>
                                <input value={doc.alias} onChange={(e) => handleInfoChange(e, 'doctors', index, 'alias')} placeholder="Alias" className="w-full bg-secondary border-border rounded-md px-3 py-2 text-sm"/>
                                <input value={doc.specialty} onChange={(e) => handleInfoChange(e, 'doctors', index, 'specialty')} placeholder="Specialty" className="w-full bg-secondary border-border rounded-md px-3 py-2 text-sm"/>
                                <input value={doc.philosophy} onChange={(e) => handleInfoChange(e, 'doctors', index, 'philosophy')} placeholder="Philosophy" className="w-full bg-secondary border-border rounded-md px-3 py-2 text-sm"/>
                            </div>
                        ))}
                         <button onClick={addDoctor} className="w-full flex items-center justify-center text-sm p-2 bg-secondary hover:bg-muted rounded-md"><PlusIcon className="h-4 w-4 mr-2"/> Add Doctor</button>
                     </div>
                 </div>
            </div>

            <div className="bg-card rounded-lg p-4">
                <h4 className="font-semibold text-foreground mb-3">3. Dynamic Knowledge Base (via Notion)</h4>
                 <p className="text-sm text-muted-foreground mb-2">시술 정보, 이벤트, 가격 정책 등 자주 변경되는 정보는 Notion 데이터베이스를 통해 관리하세요. AI가 실시간으로 Notion DB를 참조하여 최신 정보로 답변합니다.</p>
                 <p className="text-sm text-muted-foreground font-bold">정보 우선순위: Notion DB {'>'} Fixed Information {'>'} Base Persona</p>
            </div>

            <div className="pt-4">
                <button onClick={handleSaveAll} className="w-full px-6 py-3 bg-primary hover:bg-primary/90 rounded-md font-semibold">Save All AI Consultant Settings</button>
            </div>
        </section>
    );
};

export default AiConsultantSettingsTab;