import { ITags } from '../models/tags';
import Repository from '../repository';
const { Tag } = require('../modelDefinitions');
class TagRepository implements Repository<ITags, string> {
  async read(): Promise<ITags[] | undefined> {
    // throw new Error('Method not implemented.');
    return await Tag.findAll({ order: [['tag', 'ASC']] });
  }
  readById(id: string): Promise<ITags | undefined> {
    throw new Error('Method not implemented.');
  }
  update(entity: ITags): Promise<ITags | undefined> {
    throw new Error('Method not implemented.');
  }
  async create(entity: ITags): Promise<ITags | undefined> {
    throw new Error('Method not implemented.');
  }
  delete(entity: ITags): ITags {
    throw new Error('Method not implemented.');
  }
  async createOne(tag: ITags, transaction: any): Promise<ITags | undefined> {
    // throw new Error('Method not implemented.');
    const response = await Tag.create(tag, { transaction });
    return response;
  }

  async readWithSearchQuery(where: any): Promise<ITags[] | undefined> {
    return Tag.findAll({
      where: {
        ...where,
      },
      order: [['tag', 'ASC']],
    });
  }
}

export default TagRepository;
