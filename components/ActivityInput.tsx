
import React, { useState, useCallback } from 'react';
import { Activity } from '../types';
import PlusIcon from './icons/PlusIcon';
import TrashIcon from './icons/TrashIcon';

interface ActivityInputProps {
    activities: Activity[];
    onActivitiesChange: (activities: Activity[]) => void;
    onUseSampleData: () => void;
    onClearData: () => void;
}

const ActivityInput: React.FC<ActivityInputProps> = ({ activities, onActivitiesChange, onUseSampleData, onClearData }) => {
    const [newActivity, setNewActivity] = useState({ id: '', name: '', duration: '', dependencies: '' });
    const [editIndex, setEditIndex] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleAddActivity = useCallback(() => {
        if (!newActivity.id || !newActivity.duration) {
            setError("Activity ID and Duration are required.");
            return;
        }
        if (activities.find(a => a.id === newActivity.id)) {
            setError(`Activity with ID '${newActivity.id}' already exists.`);
            return;
        }

        const duration = parseFloat(newActivity.duration);
        if (isNaN(duration) || duration < 0) {
            setError("Duration must be a non-negative number.");
            return;
        }

        const dependencies = newActivity.dependencies.split(',').map(d => d.trim()).filter(Boolean);
        for (const dep of dependencies) {
            if (!activities.some(a => a.id === dep)) {
                setError(`Dependency '${dep}' does not exist.`);
                return;
            }
        }

        const activityToAdd: Activity = {
            id: newActivity.id.trim(),
            name: newActivity.name.trim() || `Activity ${newActivity.id.trim()}`,
            duration: duration,
            dependencies: dependencies,
        };

        onActivitiesChange([...activities, activityToAdd]);
        setNewActivity({ id: '', name: '', duration: '', dependencies: '' });
        setError(null);
    }, [newActivity, activities, onActivitiesChange]);

    const handleRemoveActivity = useCallback((idToRemove: string) => {
        const newActivities = activities.filter(a => a.id !== idToRemove).map(a => ({
            ...a,
            dependencies: a.dependencies.filter(dep => dep !== idToRemove)
        }));
        onActivitiesChange(newActivities);
    }, [activities, onActivitiesChange]);

    const handleUpdateActivity = (index: number, field: keyof Activity, value: any) => {
        const updatedActivities = [...activities];
        const activityToUpdate = { ...updatedActivities[index] };
    
        if (field === 'duration') {
            const numericValue = parseFloat(value);
            activityToUpdate[field] = isNaN(numericValue) || numericValue < 0 ? 0 : numericValue;
        } else if (field === 'dependencies') {
            activityToUpdate[field] = value.split(',').map((d: string) => d.trim()).filter(Boolean);
        } else {
            (activityToUpdate[field] as any) = value;
        }
    
        updatedActivities[index] = activityToUpdate;
        onActivitiesChange(updatedActivities);
    };

    return (
        <div className="bg-gray-800/50 p-6 rounded-lg shadow-lg border border-gray-700">
            <h2 className="text-2xl font-bold mb-4 text-purple-300">Project Activities</h2>
            
            <div className="space-y-4 mb-6">
                {activities.map((activity, index) => (
                    <div key={activity.id} className="bg-gray-700/50 p-4 rounded-md">
                        <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-lg text-gray-200">{activity.id} - {activity.name}</span>
                            <button onClick={() => handleRemoveActivity(activity.id)} className="text-red-400 hover:text-red-300 transition-colors">
                                <TrashIcon />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <input
                                type="text"
                                value={activity.name}
                                onChange={(e) => handleUpdateActivity(index, 'name', e.target.value)}
                                placeholder="Name"
                                className="w-full bg-gray-800 text-white p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                            <input
                                type="number"
                                value={activity.duration}
                                min="0"
                                onChange={(e) => handleUpdateActivity(index, 'duration', e.target.value)}
                                placeholder="Duration"
                                className="w-full bg-gray-800 text-white p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                            <input
                                type="text"
                                value={activity.dependencies.join(', ')}
                                onChange={(e) => handleUpdateActivity(index, 'dependencies', e.target.value)}
                                placeholder="Dependencies (A, B)"
                                className="w-full col-span-2 bg-gray-800 text-white p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-gray-900/40 p-4 rounded-lg border-t-2 border-purple-500/50">
                <h3 className="text-xl font-semibold mb-3 text-gray-200">Add New Activity</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                        type="text"
                        placeholder="ID (e.g., A)"
                        value={newActivity.id}
                        onChange={e => setNewActivity({ ...newActivity, id: e.target.value.toUpperCase() })}
                        className="bg-gray-700 p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    />
                     <input
                        type="text"
                        placeholder="Name (optional)"
                        value={newActivity.name}
                        onChange={e => setNewActivity({ ...newActivity, name: e.target.value })}
                        className="bg-gray-700 p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    />
                    <input
                        type="number"
                        placeholder="Duration"
                        min="0"
                        value={newActivity.duration}
                        onChange={e => setNewActivity({ ...newActivity, duration: e.target.value })}
                        className="bg-gray-700 p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    />
                    <input
                        type="text"
                        placeholder="Dependencies (comma-sep)"
                        value={newActivity.dependencies}
                        onChange={e => setNewActivity({ ...newActivity, dependencies: e.target.value.toUpperCase() })}
                        className="bg-gray-700 p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    />
                </div>
                 {error && <p className="text-red-400 mt-2 text-sm">{error}</p>}
                <button 
                    onClick={handleAddActivity}
                    className="mt-4 w-full flex items-center justify-center bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-md transition-all duration-200 ease-in-out transform hover:scale-105"
                >
                    <PlusIcon />
                    Add Activity
                </button>
            </div>
             <div className="mt-6 flex flex-col sm:flex-row gap-2">
                <button
                    onClick={onUseSampleData}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-md transition-colors"
                >
                    Use Sample Data
                </button>
                <button
                    onClick={onClearData}
                    className="flex-1 bg-red-800 hover:bg-red-900 text-white font-bold py-2 px-4 rounded-md transition-colors"
                >
                    Clear All
                </button>
            </div>
        </div>
    );
};

export default ActivityInput;
