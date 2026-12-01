import React from 'react';
import { BarChart3 } from 'lucide-react';
import { t } from '../i18n';

export const Progress: React.FC = () => {
    return (
        <div className="px-4 pt-4 pb-28">
            <h1 className="text-2xl font-black text-[#F2F2F5]">
                {t('progress.title')}
            </h1>

            <div className="mt-6 flex flex-col items-center rounded-3xl border border-[#272733] bg-[#16161D] px-6 py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C6FF3D]/15 text-[#C6FF3D]">
                    <BarChart3 className="h-7 w-7" />
                </div>

                <span className="mt-4 rounded-full bg-[#C6FF3D] px-3 py-1 text-xs font-extrabold text-[#0B0B0F]">
                    {t('progress.badge')}
                </span>

                <p className="mt-4 text-sm leading-relaxed text-[#8E8E9E]">
                    {t('progress.description')}
                </p>
            </div>
        </div>
    );
};