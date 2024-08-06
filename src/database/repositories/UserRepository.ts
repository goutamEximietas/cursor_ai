import { userInfo } from 'os';
import { roles } from '../../utils/constants.utils';
import { UserAttributes } from '../models/User.models';
// const  User = require('../models/user')
const { User } = require('../modelDefinitions');

const { BusinessUnit } = require('../modelDefinitions');

import Repository from '../repository';
import { datacatalog } from 'googleapis/build/src/apis/datacatalog';
import { IBusinessUnit } from '../models/BusinessUnit.models';
import { Op } from 'sequelize';

class UserRepository implements Repository<UserAttributes, string> {
  read(): Promise<UserAttributes[] | undefined> {
    throw new Error('Method not implemented.');
  }

  async readByRole(role: string): Promise<UserAttributes | undefined> {
    const user = await User.findOne({
      where: {
        role: role,
      },
    });
    // If user is found, return it
    if (user) {
      return user.toJSON() as UserAttributes;
    } else {
      return undefined;
    }
  }

  async getEmailAndName(role: string): Promise<UserAttributes | string> {
    const user = (await User.findOne({
      where: {
        role: role,
      },
    })) as UserAttributes | null;

    if (user === null) {
      return Promise.resolve('User with this role not found');
    }
    const userDetails = {
      name: user.name,
      email: user.email,
      role: user.role,
    };
    return userDetails as UserAttributes;
  }

  async readById(email: string): Promise<UserAttributes | undefined> {
    const user = await User.findOne({ where: { email } });
    // If user is found, return it
    if (user) {
      return user.toJSON() as UserAttributes;
    } else {
      return undefined;
    }
  }
  async create(entity: UserAttributes): Promise<UserAttributes | undefined> {
    const email = entity?.email;
    const role = roles.PANELIST;
    const name = entity?.name;
    const isUserValid = true;
    const token = null;
    const createdBy = entity?.email;
    const user = {
      email,
      role,
      name,
      isUserValid,
      token,
      createdBy,
    };
    const userDetails = await User.create(user);
    if (userDetails) {
      return userDetails.toJSON() as any;
    } else {
      return undefined;
    }
  }
  async update(entity: UserAttributes): Promise<UserAttributes | undefined> {
    const user = await User.findOne({ where: { email: entity.email } });
    (user as any).token = entity.token;
    user?.save();
    if (user) {
      return user.toJSON() as UserAttributes;
    } else {
      return undefined;
    }
  }
  async updateGoogleTokens(
    entity: UserAttributes,
  ): Promise<UserAttributes | undefined> {
    const user = await User.findOne({ where: { email: entity.email } });
    (user as any).googleAccessToken = entity.googleAccessToken;
    (user as any).googleRefreshToken = entity.googleRefreshToken;
    user?.save();
    if (user) {
      return user.toJSON() as UserAttributes;
    } else {
      return undefined;
    }
  }
  delete(entity: UserAttributes): UserAttributes {
    throw new Error('Method not implemented.');
  }

  async getAllBusinessUnitDetails(): Promise<
    { name: string; email: string; businessUnit: string }[] | string
  > {
    try {
      const businessUnitDetails = await BusinessUnit.findAll({
        order: [['email', 'ASC']],
        attributes: ['email', 'businessUnit'],
      });
      const buEmails = businessUnitDetails.map((bu: any) => bu.email);

      const userDataPromises = buEmails.map(async (email: string) => {
        const user = await User.findOne({
          where: { email },
          attributes: ['name', 'email'],
        });
        return user ? { name: user.name, email: user.email } : null;
      });

      const userDetails = await Promise.all(userDataPromises);

      const combinedData = businessUnitDetails
        .map((bu: any, index: number) => {
          const userDetail = userDetails[index];
          return userDetail
            ? {
                name: userDetail.name,
                email: userDetail.email,
                businessUnit: bu.businessUnit,
              }
            : null;
        })
        .filter((data: any) => data !== null);

      return combinedData;
    } catch (error) {
      console.error('Error:', error);
      return '';
    }
  }

  async getAllPanelists() {
    return User.findAll({
      where: { role: roles.PANELIST },
      attributes: ['email', 'name'],
    });
  }

  async getAllUserEmails() {
    return User.findAll({ attributes: ['email'] });
  }

  async getUsersAttributesByRole(roles: string[], attributes: string[]) {
    return User.findAll({
      where: {
        role: {
          [Op.in]: roles,
        },
      },
      order: [['email', 'ASC']],
      attributes: attributes,
    });
  }

  async addPanelistFromRequisition(
    entity: UserAttributes,
    transaction: any,
  ): Promise<UserAttributes | undefined> {
    const userDetails = await User.create(entity, {
      transaction: transaction,
    });
    if (userDetails) {
      return userDetails.toJSON() as any;
    } else {
      throw { statusCode: 500, message: 'Unable to create user' };
    }
  }
  async createNewUser(
    entity: UserAttributes,
  ): Promise<UserAttributes | undefined> {
    const userDetails = await User.create(entity);
    if (userDetails) {
      return userDetails.toJSON() as any;
    } else {
      return undefined;
    }
  }

  async createNewBusinessUnit(
    entity: IBusinessUnit,
  ): Promise<IBusinessUnit | undefined> {
    const buDetails = await BusinessUnit.create(entity);
    if (buDetails) {
      return buDetails;
    } else {
      return undefined;
    }
  }
}

export default UserRepository;
