import { ISupportAttributes } from '../models/support';
import Repository from '../repository';
const { Support } = require('../modelDefinitions');

class SupportRepository implements Repository<ISupportAttributes, string> {
  async read(): Promise<ISupportAttributes[] | undefined> {
    throw new Error('Method not implemented.');
  }
  readById(id: string): Promise<ISupportAttributes | undefined> {
    throw new Error('Method not implemented.');
  }
  update(entity: ISupportAttributes): Promise<ISupportAttributes | undefined> {
    throw new Error('Method not implemented.');
  }

  async create(
    entity: ISupportAttributes,
  ): Promise<ISupportAttributes | undefined> {
    // throw new Error('Method not implemented.');
    // console.log({entity})
    return await Support.create(entity);
  }

  delete(entity: ISupportAttributes): ISupportAttributes {
    throw new Error('Method not implemented.');
  }
}

export default SupportRepository;
