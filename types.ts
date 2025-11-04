
export interface Activity {
    id: string;
    name: string;
    duration: number;
    dependencies: string[];
}

export interface CalculatedActivity extends Activity {
    es: number; // Early Start
    ef: number; // Early Finish
    ls: number; // Late Start
    lf: number; // Late Finish
    slack: number;
    isCritical: boolean;
}

export interface CPMResult {
    activities: Map<string, CalculatedActivity>;
    criticalPath: string[];
    projectDuration: number;
    calculationOrder: string[];
}
