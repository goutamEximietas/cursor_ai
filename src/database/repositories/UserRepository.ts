import { roles, VIEW_CTC } from '../../utils/constants.utils';
import { UserAttributes } from '../models/User.models';
// const  User = require('../models/user')
const { User } = require('../modelDefinitions');

const { BusinessUnit } = require('../modelDefinitions');

import { Op, Transaction } from 'sequelize';
import { IBusinessUnit } from '../models/BusinessUnit.models';
import Repository from '../repository';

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
  async getUserDetails(role: string): Promise<UserAttributes[] | null> {
    return JSON.parse(
      JSON.stringify(
        await User.findAll({
          where: {
            role: role,
            isUserValid: true,
          },
          attributes: ['name', 'email', 'role'],
        }),
      ),
    );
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
  async updateUserDisabilityWithTransaction(
    entity: UserAttributes,
    transaction: Transaction,
  ): Promise<UserAttributes | undefined | boolean> {
    const [updateUserCount, updatedUsers] = await User.update(
      { isUserValid: false, isEmailNotificationRequired: false },
      {
        where: {
          email: entity.email,
        },
        returning: true,
        transaction,
      },
    );
    return !updatedUsers[0] ? false : updatedUsers[0];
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
        attributes: ['email', 'businessUnit', 'verticals', 'taHeads'],
      });
      const buEmails = businessUnitDetails.map((bu: any) => bu.email);
      // const userDataPromises = buEmails.map(async (email: string) => {
      //   const user = await User.findAll({
      //     where: { email: { [Op.in]: email } },
      //     attributes: ['name', 'email'],
      //   });
      //   return JSON.parse(JSON.stringify(user));
      //   return user ? { name: user.name, email: user.email } : null;
      // });

      // const userDetails = await Promise.all(userDataPromises);
      const combinedData = JSON.parse(JSON.stringify(businessUnitDetails))
        .map((bu: any, index: number) => {
          return bu;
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
        isUserValid: true,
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
    transaction: Transaction,
  ): Promise<UserAttributes | undefined> {
    const [userDetails, created] = await User.upsert(entity, {
      transaction,
      returning: true, // Ensures the method returns the updated/created entity
    });
    if (userDetails) {
      return userDetails.toJSON() as any;
    } else {
      return undefined;
    }
  }

  async createNewBusinessUnit(
    entity: IBusinessUnit,
    transaction: Transaction,
  ): Promise<IBusinessUnit | undefined> {
    const buDetails = await BusinessUnit.create(entity, { transaction });
    if (buDetails) {
      return buDetails;
    } else {
      return undefined;
    }
  }
  async getRoleByEmail(email: string): Promise<Partial<UserAttributes>> {
    try {
      const user: UserAttributes = JSON.parse(
        JSON.stringify(await User.findOne({ where: { email } })),
      );
      return { role: user.role, name: user.name };
    } catch (error) {
      throw error;
    }
  }
  async getUserGlobalSearch(where: Record<string, any>) {
    return await User.findAll({
      where: { ...where },
      attributes: ['email', 'name'],
    });
  }
  async getAllActiveUsersForEmailNotifications() {
    const response = await User.findAll({
      where: { isUserValid: true, isEmailNotificationRequired: true },
      attributes: ['email'],
      order: [['email', 'ASC']],
    });
    return response.map((user: UserAttributes) => user.email);
  }
  async removeBuOwnerFromBusinessUnits(
    businessUnits: string[],
    email: string,
    transaction: Transaction,
    emailOfRequestedUser: string,
  ) {
    const bu = await BusinessUnit.findAll({
      where: { businessUnit: { [Op.in]: businessUnits } },
      transaction,
    });
    if (bu.length === 0) {
      return false;
    }

    bu.forEach(async (bu: any) => {
      const buOwners = bu?.email ?? [];
      buOwners.splice(buOwners.indexOf(email), 1);
      await BusinessUnit.update(
        { email: buOwners },
        { where: { businessUnit: bu.businessUnit }, transaction },
      );
    });
    return true;
  }

  async removeTaHeadFromBusinessUnits(
    businessUnits: string[],
    email: string,
    transaction: Transaction,
    emailOfRequestedUser: string,
  ) {
    const bu = await BusinessUnit.findAll({
      where: { businessUnit: { [Op.in]: businessUnits } },
      transaction,
    });
    if (bu.length === 0) {
      return false;
    }

    bu.forEach(async (bu: any) => {
      const allTaHeads = bu?.taHeads ?? [];
      allTaHeads.splice(allTaHeads.indexOf(email), 1);
      await BusinessUnit.update(
        { taHeads: allTaHeads },
        { where: { businessUnit: bu.businessUnit }, transaction },
      );
    });
    return true;
  }
  async removeUser(email: string, transaction: Transaction) {
    const user = await User.findOne({ where: { email, isUserValid: true } });
    if (!user) {
      return false;
    }
    user.isUserValid = false;
    user.isEmailNotificationRequired = false;
    await user.save({ transaction });
  }
  //to get all the reportees of a TA manager
  async getAllReportees(managerEmail: string): Promise<string[]> {
    const response = await User.findOne({
      where: { email: managerEmail, role: roles.HR_RECRUITER },
      attributes: ['reportees'],
    });
    return JSON.parse(JSON.stringify(response)).reportees ?? [];
  }
  async findManagerOfUser(email: string) {
    const response = await User.findOne({
      where: { email },
      attributes: ['manager'],
    });
    return JSON.parse(JSON.stringify(response)).manager ?? null;
  }
  async updateReporteesForManager(
    managerEmail: string,
    reporteeEmails: string[],
    transaction: Transaction,
  ) {
    const response = await User.update(
      { reportees: reporteeEmails },
      { where: { email: managerEmail } },
      transaction,
    );
    if (response[0] === 0) {
      throw new Error('Manager not found');
    }
    return response[0];
  }
  async updateManagerForUser(
    email: string,
    managerEmail: string | null,
    transaction: Transaction,
  ) {
    const response = await User.update(
      { manager: managerEmail },
      { where: { email } },
      transaction,
    );
    if (response[0] === 0) {
      throw new Error('User not found');
    }
    return response[0];
  }
  async readByIdForRecruiter(
    email: string,
  ): Promise<UserAttributes | undefined> {
    const user = await User.findOne({
      where: { email, role: roles.HR_RECRUITER },
    });
    // If user is found, return it
    if (user) {
      return user.toJSON() as UserAttributes;
    } else {
      return undefined;
    }
  }
  async getHiringManagerViewCtcAccess(email: string): Promise<string[]> {
    try {
      const user = await User.findOne({
        where: { email, role: roles.HIRING_MANAGER, isUserValid: true },
        attributes: ['permissions'],
      });
      // If user is found, return it
      if (user) {
        const permissions = user.toJSON().permissions;
        if (permissions && permissions.includes(VIEW_CTC)) {
          return ['currentCTC', 'expectedCTC'];
        }
        return [];
      }
      return [];
    } catch {
      return [];
    }
  }
}
export default UserRepository;
