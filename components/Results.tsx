import React from 'react';
import { CPMResult } from '../types';

interface ResultsProps {
    cpmResult: CPMResult;
}

const VIRTUAL_START_ID = 'Start';
const VIRTUAL_FINISH_ID = 'Finish';

const Results: React.FC<ResultsProps> = ({ cpmResult }) => {
    const userCriticalPath = cpmResult.criticalPath.filter(
        id => id !== VIRTUAL_START_ID && id !== VIRTUAL_FINISH_ID
    );

    return (
        <div className="bg-gray-800/50 p-6 rounded-lg shadow-lg border border-gray-700">
            <h2 className="text-2xl font-bold mb-4 text-purple-300">Analysis Results</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-700/50 p-4 rounded-md text-center">
                    <p className="text-sm font-medium text-gray-400">Total Project Duration</p>
                    <p className="text-3xl font-bold text-white">{cpmResult.projectDuration}</p>
                </div>
                <div className="bg-gray-700/50 p-4 rounded-md text-center">
                    <p className="text-sm font-medium text-gray-400">Critical Path</p>
                    <p className="text-xl font-bold text-pink-400 tracking-wider">
                        {userCriticalPath.join(' → ')}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Results;