import { Op } from 'sequelize';
import { ITags } from '../database/models/tags';
import TagRepository from '../database/repositories/TagRepository';

class TagService {
  private repository: TagRepository = new TagRepository();

  public async readAllTags() {
    const tags = (await this.repository.read()) as ITags[];
    const tagsArray = tags.map((tag) => tag.tag);
    return tagsArray;
  }
  public async readAllTagsWithSearchQuery(searchQuery: string) {
    let where = {
      tag: { [Op.iLike]: `%${searchQuery}%` },
    };
    const tags = (await this.repository.readWithSearchQuery(where)) as ITags[];
    const tagsArray = tags.map((tag) => tag.tag);
    return tagsArray;
  }

  public async createOne(tag: string, transaction: any) {
    const response = await this.repository.createOne({ tag }, transaction);
    // console.log(response)
  }
}

export default TagService;
