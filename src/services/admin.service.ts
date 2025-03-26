import UserRepository from '../database/repositories/UserRepository';
import { UserAttributes } from '../database/models/User.models';
import { roles } from '../utils/constants.utils';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import { error } from 'console';
import { Transaction } from 'sequelize';

class adminService {
  private repository: UserRepository = new UserRepository();

  //methods
  public async createNewUser(
    entity: UserAttributes,
    transaction: Transaction,
  ): Promise<UserAttributes | undefined> {
    const userDetails: UserAttributes = {
      email: entity.email,
      name: entity.name,
      role: entity.role,
      isUserValid: entity.isUserValid,
      createdBy: entity.createdBy,
    };
    const newUser = await this.repository.createNewUser(
      userDetails,
      transaction,
    );
    if (newUser) {
      return newUser;
    } else {
      return undefined;
    }
  }

  public async createNewBusinessUnit(
    entity: IBusinessUnit,
    transaction: Transaction,
  ): Promise<IBusinessUnit | undefined> {
    try {
      const newBU: IBusinessUnit = {
        businessUnit: entity.businessUnit,
        email: entity.email,
      };
      if (newBU.businessUnit === '') {
        throw {
          statusCode: 400,
          message: 'Business unit can not be empty',
        };
      }
      const newBusinessUnit = await this.repository.createNewBusinessUnit(
        newBU,
        transaction,
      );
      if (newBusinessUnit) {
        return newBusinessUnit;
      } else {
        return undefined;
      }
    } catch (error) {
      throw error;
    }
  }
  public async createNewBusinessUnitForTaHeads(
    entity: IBusinessUnit,
    transaction: Transaction,
  ): Promise<IBusinessUnit | undefined> {
    try {
      const newBU: IBusinessUnit = {
        businessUnit: entity.businessUnit,
        taHeads: entity.taHeads,
      };
      if (newBU.businessUnit === '') {
        throw {
          statusCode: 400,
          message: 'Business unit can not be empty',
        };
      }
      const newBusinessUnit = await this.repository.createNewBusinessUnit(
        newBU,
        transaction,
      );
      if (newBusinessUnit) {
        return newBusinessUnit;
      } else {
        return undefined;
      }
    } catch (error) {
      throw error;
    }
  }
}

export default adminService;
