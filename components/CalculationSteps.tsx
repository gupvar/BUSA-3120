import React from 'react';
import { CPMResult } from '../types';

interface CalculationStepsProps {
    cpmResult: CPMResult;
}

const VIRTUAL_START_ID = 'Start';
const VIRTUAL_FINISH_ID = 'Finish';

const CalculationSteps: React.FC<CalculationStepsProps> = ({ cpmResult }) => {
    if (!cpmResult || cpmResult.activities.size === 0) {
        return null;
    }

    const orderedActivities = cpmResult.calculationOrder
        .filter(id => id !== VIRTUAL_START_ID && id !== VIRTUAL_FINISH_ID)
        .map(id => cpmResult.activities.get(id)!);

    if (orderedActivities.length === 0) return null;

    return (
        <div className="bg-gray-800/50 p-6 rounded-lg shadow-lg border border-gray-700">
            <h2 className="text-2xl font-bold mb-4 text-purple-300">Step-by-Step Calculations</h2>
            <div className="overflow-x-auto">
                <table className="w-full text-left table-auto">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-4 py-2 font-semibold text-gray-300">Activity</th>
                            <th className="px-4 py-2 font-semibold text-gray-300">Duration</th>
                            <th className="px-4 py-2 font-semibold text-gray-300">ES</th>
                            <th className="px-4 py-2 font-semibold text-gray-300">EF</th>
                            <th className="px-4 py-2 font-semibold text-gray-300">LS</th>
                            <th className="px-4 py-2 font-semibold text-gray-300">LF</th>
                            <th className="px-4 py-2 font-semibold text-gray-300">Slack</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orderedActivities.map((activity) => (
                            <tr key={activity.id} className={`border-b border-gray-700 ${activity.isCritical ? 'bg-pink-900/20 text-pink-300' : ''}`}>
                                <td className="px-4 py-3 font-medium">{activity.id} ({activity.name})</td>
                                <td className="px-4 py-3">{activity.duration}</td>
                                <td className="px-4 py-3">{activity.es}</td>
                                <td className="px-4 py-3">{activity.ef}</td>
                                <td className="px-4 py-3">{activity.ls}</td>
                                <td className="px-4 py-3">{activity.lf}</td>
                                <td className={`px-4 py-3 font-bold ${activity.isCritical ? 'text-pink-400' : 'text-gray-300'}`}>{activity.slack}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="mt-4 p-4 bg-gray-900/40 rounded-md">
                <h4 className="font-semibold text-gray-300 mb-2">Formulas Used:</h4>
                <ul className="text-sm text-gray-400 space-y-1">
                    <li><span className="font-semibold text-gray-200">Early Start (ES):</span> Max(EF of all predecessors)</li>
                    <li><span className="font-semibold text-gray-200">Early Finish (EF):</span> ES + Duration</li>
                    <li><span className="font-semibold text-gray-200">Late Finish (LF):</span> Min(LS of all successors)</li>
                    <li><span className="font-semibold text-gray-200">Late Start (LS):</span> LF - Duration</li>
                    <li><span className="font-semibold text-gray-200">Slack:</span> LS - ES or LF - EF</li>
                </ul>
            </div>
        </div>
    );
};

export default CalculationSteps;