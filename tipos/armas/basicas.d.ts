export const BASICAS: {
    id: string;
    arquetipo: string;
    nome: string;
    cores: string[];
    construir({ cor1, cor2 }: {
        cor1: any;
        cor2: any;
    }): {
        voxels: Voxels;
    };
}[];
import { Voxels } from 'guigo-voxel-engine';
