'use client';

import { LineChartProps, ChartData } from '@/types/ui-schema';

export function LineChart({ title, chartData }: LineChartProps) {
  const maxValue = Math.max(
    ...chartData.datasets.flatMap((d) => d.data),
    chartData.dangerZoneThreshold || 70000
  );
  const dangerZone = chartData.dangerZoneThreshold || 15000;

  return (
    <div className="mb-12">
      <div className="bg-white rounded-lg border border-[#E5E5E5] p-6">
        {title && (
          <h3 className="text-[11px] font-semibold text-[#737373] mb-6 uppercase tracking-wider">
            {title}
          </h3>
        )}
        
        <div className="relative h-96">
          {/* Zone de danger */}
          {chartData.showDangerZone && (
            <div
              className="absolute bottom-0 left-0 right-0 bg-red-500/5 border-t border-red-500/20 rounded-b-lg"
              style={{
                height: `${(dangerZone / maxValue) * 100}%`,
              }}
            >
              <div className="absolute top-0 left-0 right-0 px-4 py-1.5">
                <span className="text-[10px] font-semibold text-red-500 uppercase tracking-wider">
                  Zone de danger (&lt; {dangerZone.toLocaleString('fr-FR')}€)
                </span>
              </div>
            </div>
          )}

          {/* Graphique SVG */}
          <svg className="w-full h-full" viewBox="0 0 1000 384" preserveAspectRatio="none">
            {/* Grille horizontale */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
              <line
                key={ratio}
                x1="0"
                y1={ratio * 384}
                x2="1000"
                y2={ratio * 384}
                stroke="#E0E0E0"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            ))}

            {/* Lignes de données */}
            {chartData.datasets.map((dataset, datasetIndex) => {
              const isDashed = datasetIndex > 0;
              return (
                <g key={datasetIndex}>
                  <polyline
                    points={dataset.data
                      .map((value, index) => {
                        const x = (index / (dataset.data.length - 1)) * 1000;
                        const y = 384 - (value / maxValue) * 384;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke={dataset.color}
                    strokeWidth="2.5"
                    strokeDasharray={isDashed ? '6 3' : '0'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  
                  {/* Points sur les lignes */}
                  {dataset.data.map((value, index) => {
                    const x = (index / (dataset.data.length - 1)) * 1000;
                    const y = 384 - (value / maxValue) * 384;
                    return (
                      <circle
                        key={`point-${datasetIndex}-${index}`}
                        cx={x}
                        cy={y}
                        r="4"
                        fill={dataset.color}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Labels des axes X */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2 -mb-6">
            {chartData.labels.map((label, index) => {
              const totalLabels = chartData.labels.length;
              const position = (index / (totalLabels - 1)) * 100;
              return (
                <span
                  key={index}
                  className="text-xs text-[#6B7280] absolute"
                  style={{
                    left: `${position}%`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  {label}
                </span>
              );
            })}
          </div>
        </div>

        {/* Légende */}
        <div className="flex items-center gap-6 mt-6 pt-5 border-t border-[#E5E5E5]">
          {chartData.datasets.map((dataset, index) => (
            <div key={index} className="flex items-center gap-2.5">
              <div 
                className={`w-5 h-0.5 ${index > 0 ? 'border-dashed border-t-2' : ''}`}
                style={{
                  backgroundColor: index === 0 ? dataset.color : 'transparent',
                  borderColor: index > 0 ? dataset.color : 'transparent',
                }}
              />
              <span className="text-xs text-[#737373] font-medium">{dataset.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

