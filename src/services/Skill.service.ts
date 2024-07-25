import {
  areAllLettersCapital,
  capitalizeFirstLetter,
} from '../utils/functions.utils';
import SkillRepository from '../database/repositories/Skill.repository';
import { Op } from 'sequelize';
const db = require('../../models/index.js');
const sequelize = db.sequelize;
class SkillService {
  private repository: SkillRepository = new SkillRepository();

  public async create(skill: string, aliases: string[]) {
    try {
      // console.log({ skill, aliases });
      const allSkills = await this.repository.read();
      const skillsArray = allSkills?.map((skillIndex) =>
        skillIndex?.skill.toLowerCase(),
      );
      const skillToCompare = skill.toLowerCase();

      if (!skillsArray?.includes(skillToCompare)) {
        //if all are capitals then keep it as it is
        // else
        //capitalize the first letter
        if (!areAllLettersCapital(skill)) {
          skill = capitalizeFirstLetter(skill);
        }

        const response = await this.repository.createOne(skill, aliases);
        // console.log({response})
        return response;
      } else {
        throw {
          statusCode: 500,
          message: 'Skill is already present in database',
        };
      }
    } catch (error) {
      throw error;
    }
  }

  public async bulkCreate(skills: string[]) {
    try {
      const allSkills = await this.repository.read();
      // console.log(allSkills)
      const skillsArray = allSkills?.map((skillIndex) =>
        skillIndex?.skill.toLowerCase(),
      );
      // console.log({skillsArray})

      // Array of skills that need to be inserted
      const skillsToInsert = [];

      for (let skill of skills) {
        const skillToCompare = skill.toLowerCase();

        if (!skillsArray?.includes(skillToCompare)) {
          // Capitalize the first letter if all letters are not capitalized
          if (!areAllLettersCapital(skill)) {
            skill = capitalizeFirstLetter(skill);
          }
          skillsToInsert.push({ skill });
        }
      }

      if (skillsToInsert.length > 0) {
        // console.log({ skillsToInsert });
        const response = await this.repository.bulkCreate(
          skillsToInsert as any,
        );
        return response;
      } else {
        // throw {
        //   statusCode: 500,
        //   message: 'All inputted skills are already present in database',
        // };
        return [];
      }
    } catch (error) {
      throw error;
    }
  }

  public async getSkillsBySearchQuery(searchQuery: string) {
    let where = {
      [Op.or]: [
        { skill: { [Op.iLike]: `%${searchQuery}%` } },
        sequelize.where(sequelize.literal(`array_to_string(aliases, ',')`), {
          [Op.iLike]: `%${searchQuery}%`,
        }),
      ],
    };
    const response = await this.repository.findAllWithSearchQuery(where);
    return response;
  }
}

export default SkillService;
