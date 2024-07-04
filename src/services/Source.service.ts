import {
  areAllLettersCapital,
  capitalizeFirstLetter,
} from '../utils/functions.utils';
import { ISource } from '../database/models/source';
import SourceRepository from '../database/repositories/Source.repository';
import { Op } from 'sequelize';
import { cloudresourcemanager_v2 } from 'googleapis';

class SourceService {
  private repository: SourceRepository = new SourceRepository();

  public async getSourceWithSearchQuery(searchQuery: string) {
    try {
      let where = {
        source: { [Op.iLike]: `%${searchQuery}%` },
      };
      const response = await this.repository.findAllWithSearchQuery(where);
      const sourcesArray = response.map(
        (sourceIndex: ISource) => sourceIndex.source,
      );
      return sourcesArray;
    } catch (error) {
      throw error;
    }
  }
  public async getAllSources() {
    try {
      const sources = (await this.repository.read()) as ISource[];
      const sourcesArray = sources.map((sourceIndex) => sourceIndex.source);
      return sourcesArray;
    } catch (error) {
      throw error;
    }
  }

  public async create(source: string) {
    try {
      const allSources = await this.repository.read();
      const sourceArray = allSources?.map((sourceIndex) =>
        sourceIndex?.source.toLowerCase(),
      );
      const sourceToCompare = source.toLowerCase();
      if (sourceArray?.includes(sourceToCompare)) {
        throw { statusCode: 500, message: 'Source already exist' };
      } else {
        // Capitalize the first letter if all letters are not capitalized
        if (!areAllLettersCapital(source)) {
          source = capitalizeFirstLetter(source);
        }
      }
      const response = await this.repository.create({ source });
      if (response === undefined) {
        throw new Error('Source already exist');
      }
      return response;
    } catch (error) {
      throw error;
    }
  }
}

export default SourceService;
