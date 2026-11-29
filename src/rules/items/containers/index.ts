import { itemTable } from '../shared';
const table = itemTable('container', 'Containers');
export default {...table, evidence:[...table.evidence,
    'dnd5e6.1.2 ContainerData contentsCount/contentsWeight/computeCapacity; shared physical tree']};
