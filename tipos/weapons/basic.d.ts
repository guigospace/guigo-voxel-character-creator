export const BASIC_WEAPONS: {
    id: string;
    archetype: string;
    name: string;
    colors: string[];
    build({ color1, color2 }: {
        color1: any;
        color2: any;
    }): {
        voxels: Voxels;
    };
}[];
import { Voxels } from 'guigo-voxel-engine';
