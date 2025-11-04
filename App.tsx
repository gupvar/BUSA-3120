
import React, { useState, useMemo, useCallback } from 'react';
import { Activity, CPMResult } from './types';
import { calculateCPM } from './services/cpmService';
import ActivityInput from './components/ActivityInput';
import NetworkDiagram from './components/NetworkDiagram';
import CalculationSteps from './components/CalculationSteps';
import Results from './components/Results';

const sampleActivities: Activity[] = [
    { id: 'A', name: 'Activity A', duration: 2, dependencies: [] },
    { id: 'B', name: 'Activity B', duration: 3, dependencies: ['A'] },
    { id: 'C', name: 'Activity C', duration: 4, dependencies: ['A'] },
    { id: 'D', name: 'Activity D', duration: 5, dependencies: ['B'] },
    { id: 'E', name: 'Activity E', duration: 2, dependencies: ['C'] },
    { id: 'F', name: 'Activity F', duration: 3, dependencies: ['D', 'E'] },
];

const App: React.FC = () => {
    const [activities, setActivities] = useState<Activity[]>(sampleActivities);
    const [error, setError] = useState<string | null>(null);

    const cpmResult: CPMResult | null = useMemo(() => {
        try {
            setError(null);
            return calculateCPM(activities);
        } catch (e: any) {
            setError(e.message);
            return null;
        }
    }, [activities]);

    const handleActivitiesChange = useCallback((newActivities: Activity[]) => {
        setActivities(newActivities);
    }, []);
    
    const handleUseSampleData = () => {
        setActivities(sampleActivities);
    };

    const handleClearData = () => {
        setActivities([]);
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="text-center mb-8">
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
                        Critical Path Method Analyzer
                    </h1>
                    <p className="mt-2 text-lg text-gray-400">
                        Visualize your project network and instantly find the critical path.
                    </p>
                </header>

                <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1 space-y-6">
                        <ActivityInput 
                          activities={activities} 
                          onActivitiesChange={handleActivitiesChange}
                          onUseSampleData={handleUseSampleData}
                          onClearData={handleClearData} 
                        />
                    </div>
                    <div className="lg:col-span-2 space-y-8">
                        {error && (
                            <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert">
                                <strong className="font-bold">Error: </strong>
                                <span className="block sm:inline">{error}</span>
                            </div>
                        )}

                        {!error && cpmResult && (
                            <>
                                <NetworkDiagram activities={activities} cpmResult={cpmResult} />
                                <Results cpmResult={cpmResult} />
                                <CalculationSteps cpmResult={cpmResult} />
                            </>
                        )}
                        
                        {activities.length === 0 && !error && (
                            <div className="text-center py-20 px-6 bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-700">
                                <h3 className="text-2xl font-semibold text-gray-300">Project data is empty</h3>
                                <p className="mt-2 text-gray-500">Add some activities or use sample data to get started.</p>
                            </div>
                        )}
                    </div>
                </main>

                <footer className="text-center mt-12 text-gray-500 text-sm">
                    <p>Built for Operations Management Students | Powered by React & D3.js</p>
                </footer>
            </div>
        </div>
    );
};

export default App;
