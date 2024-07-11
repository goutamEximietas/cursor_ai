import { SkillsAttributes } from '../models/skills';
import Repository from '../repository';

const { Skills } = require('../modelDefinitions');

class SkillRepository implements Repository<SkillsAttributes, string> {
  async read(): Promise<SkillsAttributes[] | undefined> {
    // throw new Error('Method not implemented.');
    return (await Skills.findAll()) as any[];
  }
  readById(id: string): Promise<SkillsAttributes | undefined> {
    throw new Error('Method not implemented.');
  }
  update(entity: SkillsAttributes): Promise<SkillsAttributes | undefined> {
    throw new Error('Method not implemented.');
  }

  async bulkCreate(entity: any): Promise<SkillsAttributes | undefined> {
    // throw new Error('Method not implemented.');
    const response = await Skills.bulkCreate(entity, {
      ignoreDuplicates: true,
    });
    return response;
  }

  async create(
    entity: SkillsAttributes,
  ): Promise<SkillsAttributes | undefined> {
    throw new Error('Method not implemented.');
  }

  async createOne(
    skill: string,
    aliases: string[],
  ): Promise<SkillsAttributes | undefined> {
    // throw new Error('Method not implemented.');
    const response = await Skills.create({
      skill,
      aliases,
    });
    return response;
  }

  delete(entity: SkillsAttributes): SkillsAttributes {
    throw new Error('Method not implemented.');
  }
  findAllWithSearchQuery(where: any) {
    return Skills.findAll({
      where: {
        ...where,
      },
      order: [['skill', 'ASC']],
    });
  }
}

export default SkillRepository;
