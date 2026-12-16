import { EntityPage } from '../components/EntityPage';
import { ENTITIES, type EntityKey } from '../data/entities';

interface EntityRouteProps {
  entityKey: EntityKey;
}

export function EntityRoute({ entityKey }: EntityRouteProps) {
  return <EntityPage entity={ENTITIES[entityKey]} />;
}

