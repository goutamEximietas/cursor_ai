import { ISource } from '../../database/models/source';
import Repository from '../repository';

const { Source } = require('../modelDefinitions');

class SourceRepository implements Repository<ISource, string> {
  async read(): Promise<ISource[] | undefined> {
    // throw new Error('Method not implemented.');
    return (await Source.findAll({ order: [['source', 'ASC']] })) as any[];
  }
  readById(id: string): Promise<ISource | undefined> {
    throw new Error('Method not implemented.');
  }
  update(entity: ISource): Promise<ISource | undefined> {
    throw new Error('Method not implemented.');
  }
  async create(entity: ISource): Promise<ISource | undefined> {
    // throw new Error('Method not implemented.');
    try {
      const response = await Source.create(entity);
      return response;
    } catch (error) {
      return undefined;
    }
  }

  delete(entity: ISource): ISource {
    throw new Error('Method not implemented.');
  }
  findAllWithSearchQuery(where: any) {
    return Source.findAll({
      where: {
        ...where,
      },
      order: [['source', 'ASC']],
    });
  }
}

export default SourceRepository;
