import { Activity, CalculatedActivity, CPMResult } from '../types';

const VIRTUAL_START_ID = 'Start';
const VIRTUAL_FINISH_ID = 'Finish';

export const calculateCPM = (activities: Activity[]): CPMResult => {
    if (activities.length === 0) {
        return {
            activities: new Map(),
            criticalPath: [],
            projectDuration: 0,
            calculationOrder: []
        };
    }

    // Create virtual start and finish nodes
    const virtualStart: Activity = { id: VIRTUAL_START_ID, name: 'Start', duration: 0, dependencies: [] };
    const virtualFinish: Activity = { id: VIRTUAL_FINISH_ID, name: 'Finish', duration: 0, dependencies: [] };

    const activityMap = new Map<string, Activity>(activities.map(a => [a.id, a]));
    const allActivityIds = new Set(activities.map(a => a.id));
    const allDependencies = new Set(activities.flatMap(a => a.dependencies));

    // Augment activities with virtual nodes
    const augmentedActivities: Activity[] = [...activities];

    // Find original start nodes (no dependencies) and connect them to virtual start
    const originalStartNodes = activities.filter(a => a.dependencies.length === 0);
    if (originalStartNodes.length === 0 && activities.length > 0) {
        // If all nodes have dependencies, we might have a cycle, which will be caught later,
        // but for graph construction, we assume no nodes are start nodes.
    } else {
        augmentedActivities.push(virtualStart);
        originalStartNodes.forEach(a => a.dependencies.push(VIRTUAL_START_ID));
    }


    // Find original end nodes (not a dependency for any other node) and connect them to virtual finish
    const originalEndNodes = activities.filter(a => !allDependencies.has(a.id));
     if (originalEndNodes.length === 0 && activities.length > 0) {
        // This case can happen with cycles, which are handled later.
    } else {
        augmentedActivities.push(virtualFinish);
        virtualFinish.dependencies = originalEndNodes.map(a => a.id);
    }


    const calculatedActivities = new Map<string, CalculatedActivity>();
    augmentedActivities.forEach(a => {
        calculatedActivities.set(a.id, { ...a, es: 0, ef: 0, ls: 0, lf: 0, slack: 0, isCritical: false });
    });

    const adj: { [key: string]: string[] } = {};
    const revAdj: { [key: string]: string[] } = {};
    const inDegree: { [key: string]: number } = {};

    augmentedActivities.forEach(a => {
        adj[a.id] = [];
        revAdj[a.id] = [];
        inDegree[a.id] = 0;
    });

    augmentedActivities.forEach(a => {
        a.dependencies.forEach(depId => {
            // Check against the augmented list
            if (!calculatedActivities.has(depId)) {
                throw new Error(`Dependency '${depId}' for activity '${a.id}' does not exist.`);
            }
            adj[depId].push(a.id);
            revAdj[a.id].push(depId);
            inDegree[a.id]++;
        });
    });

    // Topological sort
    const queue: string[] = [];
    augmentedActivities.forEach(a => {
        if (inDegree[a.id] === 0) {
            queue.push(a.id);
        }
    });

    const calculationOrder: string[] = [];
    while (queue.length > 0) {
        const u = queue.shift()!;
        calculationOrder.push(u);
        (adj[u] || []).forEach(v => {
            inDegree[v]--;
            if (inDegree[v] === 0) {
                queue.push(v);
            }
        });
    }

    if (calculationOrder.length !== augmentedActivities.length) {
        throw new Error("A cyclic dependency was detected in the project activities. Please check the dependencies.");
    }

    // Forward Pass
    calculationOrder.forEach(activityId => {
        const activity = calculatedActivities.get(activityId)!;
        const maxEFOfDeps = Math.max(0, ...activity.dependencies.map(depId => calculatedActivities.get(depId)!.ef));
        activity.es = maxEFOfDeps;
        activity.ef = activity.es + activity.duration;
    });

    const projectDuration = calculatedActivities.get(VIRTUAL_FINISH_ID)?.ef ?? Math.max(0, ...Array.from(calculatedActivities.values()).map(a => a.ef));


    // Backward Pass
    [...calculationOrder].reverse().forEach(activityId => {
        const activity = calculatedActivities.get(activityId)!;
        const successors = adj[activityId] || [];
        if (successors.length === 0) {
            activity.lf = projectDuration;
        } else {
            const minLSOfSuccessors = Math.min(...successors.map(succId => calculatedActivities.get(succId)!.ls));
            activity.lf = minLSOfSuccessors;
        }
        activity.ls = activity.lf - activity.duration;
    });

    // Calculate Slack and Critical Path
    const criticalPath: string[] = [];
    calculatedActivities.forEach(activity => {
        activity.slack = activity.ls - activity.es;
        // Use a small epsilon for floating point comparison
        if (Math.abs(activity.slack) < 1e-9) {
            activity.isCritical = true;
            criticalPath.push(activity.id);
        }
    });

    // To ensure critical path is ordered
    const orderedCriticalPath = calculationOrder.filter(id => criticalPath.includes(id));


    return {
        activities: calculatedActivities,
        criticalPath: orderedCriticalPath,
        projectDuration,
        calculationOrder
    };
};
