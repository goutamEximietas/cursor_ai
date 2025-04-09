import UserRepository from '../database/repositories/UserRepository';
import { UserAttributes } from '../database/models/User.models';
import { roles } from '../utils/constants.utils';
import { getPanelistName } from '../utils/functions.utils';
import { Op, Transaction } from 'sequelize';
import CandidateService from '../services/Candidate.service';
import e from 'express';
class UserService {
  private repository: UserRepository = new UserRepository();
  private candidateService = new CandidateService();
  // methods
  public createUser(
    entity: UserAttributes,
  ): Promise<UserAttributes | undefined> {
    return this.repository.create(entity);
  }
  public readUser(email: string) {
    return this.repository.readById(email);
  }
  public updateUser(user: UserAttributes) {
    return this.repository.update(user);
  }
  public updateUserWithTransaction(
    user: UserAttributes,
    transaction: Transaction,
  ) {
    return this.repository.updateUserDisabilityWithTransaction(
      user,
      transaction,
    );
  }
  public updateGoogleTokenOfUser(user: UserAttributes) {
    return this.repository.updateGoogleTokens(user);
  }
  public getAllBusinessUnitDetails() {
    return this.repository.getAllBusinessUnitDetails();
  }

  public async getAllPanelists() {
    const panelists = await this.repository.getAllPanelists();
    const panelistEmails = panelists.map((panelist: any) => panelist.email);
    return panelistEmails;
  }

  public async getAllUserEmails() {
    const users = await this.repository.getAllUserEmails();
    const userEmails = users.map((user: any) => user.email);
    return userEmails;
  }

  public async ifUserExist(email: string) {
    const user = await this.repository.readById(email);
    if (user === undefined) return false;
    else return true;
  }

  public async addPanelistFromRequisition(
    email: string,
    transaction: any,
    createdBy: string,
  ) {
    const role = roles?.PANELIST;
    const name = getPanelistName(email);
    const isUserValid = true;
    const token = null;
    const entity = {
      email,
      role,
      name,
      isUserValid,
      token,
      createdBy,
    };
    const response = await this.repository.addPanelistFromRequisition(
      entity,
      transaction,
    );
  }

  public async getUsersByRoles(
    roles: string[],
    attributes: string[] = ['email'],
  ) {
    return await this.repository.getUsersAttributesByRole(
      roles,
      (attributes = ['email']),
    );
  }

  public async updateUserValidityStatus(
    role: string,
    emailID: string,
    newOwnerEmail: string,
    transaction: Transaction,
  ) {
    const roleOfUserToBeDisabled = role; //TODO add functionality on basis of role
    let readUserResponse = await this.readUser(emailID);
    if (!readUserResponse) throw Error('No such user found');
    if (readUserResponse.role !== roles.HR_RECRUITER)
      throw Error('User role is not of recruiter'); //TODO change this later when other roles are to be deactivated;

    const updateCandidateAndApplicationOwnershipResponse =
      await this.candidateService.updateAssigneeOfCandidatesAndApplications(
        emailID,
        newOwnerEmail,
        transaction,
      );
    if (!updateCandidateAndApplicationOwnershipResponse)
      throw Error(
        'Unable to update the ownership of the candidates for the user',
      );
    //TODO: remove the email from reportees/manager
    const updateUserResponse = await this.updateUserWithTransaction(
      readUserResponse,
      transaction,
    );
    if (!updateUserResponse) throw Error('Unable to disable user');
    return updateCandidateAndApplicationOwnershipResponse;
  }
  public async getRoleByEmail(email: string) {
    try {
      return this.repository.getRoleByEmail(email);
    } catch (error) {
      throw error;
    }
  }
  public async globalSearch(searchQuery: string, email: string, role: string) {
    if (
      ![roles.ADMIN, roles.BU_OWNER, roles.HEAD_HR, roles.FINANCE].includes(
        role,
      )
    ) {
      return [];
    }
    const whereClause = {
      [Op.and]: [
        { isUserValid: true },
        {
          [Op.or]: [
            { email: { [Op.iLike]: `%${searchQuery}%` } },
            { name: { [Op.iLike]: `%${searchQuery}%` } },
          ],
        },
      ],
    };

    return JSON.parse(
      JSON.stringify(await this.repository.getUserGlobalSearch(whereClause)),
    );
  }
  public async getAllActiveUsersForEmailNotifications() {
    return await this.repository.getAllActiveUsersForEmailNotifications();
  }
  public async removeBuOwnerFromBusinessUnits(
    businessUnits: string[],
    email: string,
    transaction: Transaction,
    emailOfRequestedUser: string,
  ) {
    return await this.repository.removeBuOwnerFromBusinessUnits(
      businessUnits,
      email,
      transaction,
      emailOfRequestedUser,
    );
  }
  public async removeTaHeadFromBusinessUnits(
    businessUnits: string[],
    email: string,
    transaction: Transaction,
    emailOfRequestedUser: string,
  ) {
    return await this.repository.removeTaHeadFromBusinessUnits(
      businessUnits,
      email,
      transaction,
      emailOfRequestedUser,
    );
  }
  public async removeUser(email: string, transaction: Transaction) {
    return await this.repository.removeUser(email, transaction);
  }
  public async getAllReportees(email: string) {
    return await this.repository.getAllReportees(email);
  }
  public async findManagerOfUser(email: string) {
    return await this.repository.findManagerOfUser(email);
  }
  public async updateReporteesForManager(
    managerEmail: string,
    reporteeEmails: string[],
    transaction: Transaction,
  ) {
    try {
      if (!managerEmail) {
        throw new Error('Manager email is required.');
      }

      const managerDetails =
        await this.repository.readByIdForRecruiter(managerEmail);
      if (!managerDetails || !managerDetails.isUserValid) {
        throw new Error('Invalid manager email.');
      }
      if (managerDetails.manager) {
        throw new Error(
          `Manager ${managerEmail} already reports to ${managerDetails.manager}`,
        );
      }

      const existingReportees = managerDetails.reportees ?? [];
      const newReportees: string[] = [];

      //first remove all the reportees of the manager
      // if (existingReportees.length > 0) {
      await this.repository.updateReporteesForManager(
        managerEmail,
        [],
        transaction,
      );
      // }
      // then remove the manager from the reportees
      existingReportees.forEach(async (reporteeEmail: string) => {
        //remove the manager from the reportees
        await this.repository.updateManagerForUser(
          reporteeEmail,
          null,
          transaction,
        );
      });

      for (const reporteeEmail of reporteeEmails) {
        if (reporteeEmail === managerEmail) {
          throw new Error(
            `Reportee ${reporteeEmail} cannot be the same as the manager.`,
          );
        }

        const reporteeDetails =
          await this.repository.readByIdForRecruiter(reporteeEmail);
        if (!reporteeDetails || !reporteeDetails.isUserValid) {
          throw new Error(`Invalid reportee email: ${reporteeEmail}`);
        }

        // if (existingReportees.includes(reporteeEmail)) {
        //   throw new Error(`Reportee ${reporteeEmail} is already a reportee of manager ${managerEmail}.`);
        // }

        const reporteeHasReportees =
          (reporteeDetails.reportees ?? []).length > 0;
        if (reporteeHasReportees) {
          throw new Error(
            `Reportee ${reporteeEmail} is already a manager and cannot be assigned as a reportee.`,
          );
        }

        const currentManager =
          await this.repository.findManagerOfUser(reporteeEmail);
        if (currentManager && currentManager !== managerEmail) {
          // get allReportees of the hiring manager
          const reporteesOfManager =
            await this.repository.getAllReportees(currentManager);
          // remove the reportee from the current manager
          const updatedReportees = reporteesOfManager.filter(
            (email: string) => email !== reporteeEmail,
          );
          await this.repository.updateReporteesForManager(
            currentManager,
            updatedReportees,
            transaction,
          );
        }

        newReportees.push(reporteeEmail);
      }

      const updatedReportees = [...newReportees];
      await this.repository.updateReporteesForManager(
        managerEmail,
        Array.from(new Set(updatedReportees)),
        transaction,
      );

      for (const reporteeEmail of newReportees) {
        await this.repository.updateManagerForUser(
          reporteeEmail,
          managerEmail,
          transaction,
        );
      }

      return newReportees;
    } catch (error: any) {
      console.error('Error in updateReporteesForManager:', error.message);
      throw error;
    }
  }
}

export default UserService;
