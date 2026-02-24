'use client';

import { ChartData, Scenario } from '@/types/ui-schema';

interface MultiScenarioChartProps {
  title?: string;
  description?: string;
  chartData: ChartData;
  scenarios?: Scenario[];
}

export function MultiScenarioChart({ title, description, chartData, scenarios }: MultiScenarioChartProps) {
  const maxValue = Math.max(
    ...chartData.datasets.flatMap((d) => d.data),
    chartData.dangerZoneThreshold || 70000
  );
  const dangerZone = chartData.dangerZoneThreshold || 15000;

  // Générer les scénarios si non fournis
  const defaultScenarios: Array<{ name: string; data: number[]; color: string; strokeDasharray: string }> = [
    {
      name: 'Optimistic scenario',
      data: chartData.datasets[1]?.data.map((val, i) => {
        const base = chartData.datasets[0]?.data[i] || 0;
        return Math.min(base * 1.15, val + 10000);
      }) || [],
      color: '#10B981',
      strokeDasharray: '4 4',
    },
    {
      name: 'Current scenario',
      data: chartData.datasets[0]?.data || [],
      color: '#6B7280',
      strokeDasharray: '0',
    },
    {
      name: 'Simulated scenario',
      data: chartData.datasets[1]?.data || [],
      color: '#1A1A1A',
      strokeDasharray: '8 4',
    },
    {
      name: 'Pessimistic scenario',
      data: chartData.datasets[1]?.data.map((val) => Math.max(val - 8000, dangerZone - 5000)) || [],
      color: '#EF4444',
      strokeDasharray: '2 2',
    },
  ];

  const displayScenarios = scenarios 
    ? scenarios.map(s => ({
        name: s.title,
        data: chartData.datasets[0]?.data || [],
        color: s.color === 'emerald' ? '#10B981' : s.color === 'red' ? '#EF4444' : '#6B7280',
        strokeDasharray: s.type === 'realistic' ? '0' : '4 4',
      }))
    : defaultScenarios;

  return (
    <div className="mb-16">
      <div className="bg-white rounded-lg border border-[#E0E0E0] p-8">
        {(title || description) && (
          <div className="mb-8">
            {title && (
              <h3 className="text-xs font-medium text-[#6B7280] mb-2 uppercase tracking-wider">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-sm text-[#6B7280] font-light leading-relaxed">
                {description}
              </p>
            )}
          </div>
        )}
        
        <div className="relative h-[500px]">
          {/* Zone de danger */}
          {chartData.showDangerZone && (
            <div
              className="absolute bottom-0 left-0 right-0 bg-red-500/8 border-t border-red-500/20 rounded-b-lg"
              style={{
                height: `${(dangerZone / maxValue) * 100}%`,
              }}
            >
              <div className="absolute top-0 left-0 right-0 px-4 py-2">
                <span className="text-xs font-medium text-red-600">
                  Zone de danger (&lt; {dangerZone.toLocaleString('fr-FR')}€)
                </span>
              </div>
            </div>
          )}

          {/* Graphique SVG avec toutes les projections */}
          <svg className="w-full h-full" viewBox="0 0 1000 500" preserveAspectRatio="none">
            {/* Grille horizontale */}
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((ratio) => (
              <line
                key={ratio}
                x1="0"
                y1={ratio * 500}
                x2="1000"
                y2={ratio * 500}
                stroke="#E0E0E0"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
            ))}

            {/* Lignes de projection pour chaque scénario */}
            {displayScenarios.map((scenario, scenarioIndex) => (
              <g key={scenarioIndex}>
                <polyline
                  points={scenario.data
                    .map((value, index) => {
                      const x = (index / (scenario.data.length - 1)) * 1000;
                      const y = 500 - (value / maxValue) * 500;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke={scenario.color}
                  strokeWidth={scenarioIndex === 1 ? '3' : '2.5'}
                  strokeDasharray={scenario.strokeDasharray}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={scenarioIndex === 1 ? 1 : 0.7}
                />
                
                {/* Points sur les lignes */}
                {scenario.data.map((value, index) => {
                  const x = (index / (scenario.data.length - 1)) * 1000;
                  const y = 500 - (value / maxValue) * 500;
                  return (
                    <circle
                      key={`point-${scenarioIndex}-${index}`}
                      cx={x}
                      cy={y}
                      r={scenarioIndex === 1 ? '5' : '4'}
                      fill={scenario.color}
                      opacity={scenarioIndex === 1 ? 1 : 0.7}
                    />
                  );
                })}
              </g>
            ))}
          </svg>

          {/* Labels des axes X */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2 -mb-6">
            {chartData.labels.map((label, index) => {
              const totalLabels = chartData.labels.length;
              const position = (index / (totalLabels - 1)) * 100;
              return (
                <span
                  key={index}
                  className="text-xs text-[#6B7280] absolute font-light"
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

          {/* Labels des axes Y */}
          <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between py-2 -ml-12">
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const value = Math.round((1 - ratio) * maxValue);
              return (
                <span
                  key={ratio}
                  className="text-xs text-[#6B7280] font-light"
                >
                  {value.toLocaleString('fr-FR')}€
                </span>
              );
            })}
          </div>
        </div>

        {/* Légende détaillée */}
        <div className="mt-8 pt-6 border-t border-[#E0E0E0]">
          <div className="grid grid-cols-2 gap-4">
            {displayScenarios.map((scenario, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-0.5 ${
                      scenario.strokeDasharray !== '0' ? 'border-t-2 border-dashed' : ''
                    }`}
                    style={{
                      backgroundColor: scenario.strokeDasharray === '0' ? scenario.color : 'transparent',
                      borderColor: scenario.color,
                    }}
                  />
                  <span className="text-sm text-[#1A1A1A] font-light">{scenario.name}</span>
                </div>
                <div className="ml-auto">
                  <span className="text-xs text-[#6B7280] font-light">
                    Min: {Math.min(...scenario.data).toLocaleString('fr-FR')}€
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

