import { Op, Sequelize, Transaction, QueryTypes } from 'sequelize';
import { UserAttributes } from '../../database/models/User.models';
import {
  getQuertyforTechnicalHoldApplications,
  getQueryForJoinersReport,
  getQueryForOfferedReportWithStatus,
  getQueryForOfferStatusReport,
  getQueryForReport,
  getTaTeamDashboard,
  mergeResults,
  REPORT_TYPE,
  requisitionStatus,
  roles,
  TypeReportQueryType,
} from '../../utils/constants.utils';
import { IBusinessUnit } from '../models/BusinessUnit.models';
const dbDetails = require('../../../models/index.js');

const sequelize = dbDetails.sequelize;

const {
  BusinessUnit,
  User,
  Requisition,
  Application: ApplicationModel,
  Title,
} = require('../modelDefinitions');

import { ITitles } from 'database/models/title';
import {
  requisitionAttributes,
  safeFetchAllowedAttributesForRequisition,
} from '../../utils/allowedAttributes.utils';
import {
  getResourceProjectionAttributes,
  getResourceProjectionAttributesAccordingToRole,
} from '../../utils/functions.utils';
import { IRequisition } from '../models/Requisition.models';
import Repository from '../repository';
import UserService from 'services/User.service';
import UserRepository from './UserRepository';
const userRepository = new UserRepository();

class RequisitionRepository implements Repository<IRequisition, string> {
  read(): Promise<IRequisition[] | undefined> {
    throw new Error('Method not implemented.');
  }
  async readById(
    requisitionID: string | number,
  ): Promise<IRequisition | undefined> {
    const responseData = await Requisition.findOne({
      where: {
        requisitionID: Number(requisitionID),
        isRequisitionDeleted: false,
      },
    });
    return responseData as IRequisition;

    // return data[0]; //change it to get responses from database
  }
  async readOneWithTransaction(
    requisitionID: number,
    transaction: Transaction,
  ): Promise<IRequisition | null> {
    // const responseData = await Requisition.findByPk(requisitionID);
    const responseData = JSON.parse(
      JSON.stringify(
        await Requisition.findOne({
          where: {
            requisitionID: Number(requisitionID),
            isRequisitionDeleted: false,
          },
          transaction,
        }),
      ),
    );
    return responseData as IRequisition;

    // return data[0]; //change it to get responses from database
  }
  async readByIdWithTransaction(
    requisitionID: number,
    transaction: Transaction,
  ): Promise<IRequisition | null> {
    // const responseData = await Requisition.findByPk(requisitionID);
    const responseData = JSON.parse(
      JSON.stringify(
        await Requisition.findOne({
          where: {
            requisitionID: Number(requisitionID),
            isRequisitionDeleted: false,
            requisitionStatus: requisitionStatus.ACTIVE,
          },
          transaction,
        }),
      ),
    );
    return responseData as IRequisition;

    // return data[0]; //change it to get responses from database
  }
  async countRequisitionWithWhereClause(
    where: Record<string, any>,
  ): Promise<number> {
    return await Requisition.count({ where });
  }

  async readByIdAndRole(
    requisitionID: string,
    role: string,
    userEmail: string,
  ): Promise<IRequisition | undefined> {
    let whereClause = {};
    if ([roles.FINANCE, roles.HEAD_HR, roles.ADMIN].includes(role)) {
      //for finance and head hr
      whereClause = {
        requisitionID: Number(requisitionID),
        isRequisitionDeleted: false,
      };
    } else if ([roles.BU_OWNER].includes(role)) {
      //for bu owner
      const buDetails = await this.getBusinessUnits(userEmail);
      const businessUnits = buDetails.map((item) => item.businessUnit);
      whereClause = {
        requisitionID: Number(requisitionID),
        isRequisitionDeleted: false,
        [Op.or]: [
          { businessUnit: { [Op.in]: [...(businessUnits ?? [])] } },
          { hiringManager: userEmail },
          { screeners: { [Op.contains]: [userEmail] } },
        ],
      };
    } else if ([roles.BU_TA_HEAD].includes(role)) {
      //for bu TA Head
      const buDetails = await this.getBusinessUnitsForTaHead(userEmail);
      const businessUnits = buDetails.map((item) => item.businessUnit);
      whereClause = {
        requisitionID: Number(requisitionID),
        isRequisitionDeleted: false,
        [Op.or]: [
          { businessUnit: { [Op.in]: [...(businessUnits ?? [])] } },
          { hiringManager: userEmail },
          { screeners: { [Op.contains]: [userEmail] } },
        ],
      };
    } else if ([roles.HIRING_MANAGER].includes(role)) {
      //for hiring manager
      whereClause = {
        requisitionID: Number(requisitionID),
        isRequisitionDeleted: false,
        [Op.or]: [
          { hiringManager: userEmail },
          { createdBy: userEmail },
          { screeners: { [Op.contains]: [userEmail] } },
        ],
      };
    } else if ([roles.HR_RECRUITER].includes(role)) {
      //get the reportees of the recruiter
      const reportees = await userRepository.getAllReportees(userEmail);
      const userEmailsArray = [...reportees, userEmail];
      //for hr recruiter
      whereClause = {
        requisitionID: Number(requisitionID),
        isRequisitionDeleted: false,
        [Op.or]: [
          { hiringManager: { [Op.in]: userEmailsArray } },
          { createdBy: { [Op.in]: userEmailsArray } },
          { hrRecruiters: { [Op.overlap]: userEmailsArray } },
          // { panelists: { [Op.contains]: [userEmail] } },
          { screeners: { [Op.overlap]: userEmailsArray } },
        ],
      };
    } else {
      //for panelist
      whereClause = {
        requisitionID: Number(requisitionID),
        isRequisitionDeleted: false,
        screeners: { [Op.contains]: [userEmail] },
      };
    }
    // const responseData = await Requisition.findByPk(requisitionID);
    const responseData = await Requisition.findOne({
      where: { ...whereClause },
    });
    return responseData as IRequisition;

    // return data[0]; //change it to get responses from database
  }
  async create(entity: IRequisition): Promise<IRequisition> {
    // const responseData = await Requisition.create(entity as Omit<any, string>);
    // return responseData as IRequisition;
    throw new Error('Method not implemented.');
  }
  async createOne(
    entity: IRequisition,
    transaction: any,
  ): Promise<IRequisition> {
    const responseData = await Requisition.create(entity as Omit<any, string>, {
      transaction: transaction,
    });
    return responseData as IRequisition;
  }
  async update(entity: IRequisition): Promise<IRequisition> {
    await (entity as any).save();
    return entity as IRequisition;
  }
  delete(entity: IRequisition): IRequisition {
    throw new Error('Method not implemented.');
  }
  async deleteById(
    requisitionID: string,
    email: string,
  ): Promise<IRequisition | boolean> {
    const [affectedRowCount, affectedRows] = await Requisition.update(
      { isRequisitionDeleted: true, updatedBy: email },
      {
        where: {
          requisitionID: Number(requisitionID),
          isRequisitionDeleted: false,
          requisitionStatus: requisitionStatus.PENDING,
        },
        returning: true,
      },
    );
    return !affectedRows?.[0] ? false : affectedRows[0];
  }
  async findRequisitionWithWhereClause(
    pageSize: number = 1,
    offset: number = 1,
    where: any,
    attributes: Array<string> | null,
    userRole: string,
    order: string,
    orderKey: string,
  ) {
    return Requisition.findAll({
      limit: pageSize,
      offset: offset,
      where: {
        ...where,
      },
      attributes: getResourceProjectionAttributesAccordingToRole(
        requisitionAttributes,
        attributes,
        userRole,
      ),
      order: [[orderKey, order]],
    });
  }

  async findAllWithoutPagination(
    where: any,
    attributes: Array<string> | null,
    userRole: string,
  ) {
    return Requisition.findAll({
      where: {
        ...where,
      },
      attributes: getResourceProjectionAttributesAccordingToRole(
        requisitionAttributes,
        attributes,
        userRole,
      ),
      order: [['requisitionID', 'DESC']],
    });
  }
  async getRequisitionsByName(where: any, attributes: Array<string> | null) {
    return Requisition.findAll({
      where: {
        ...where,
      },
      attributes: getResourceProjectionAttributes(
        attributes,
        safeFetchAllowedAttributesForRequisition,
      ),
    });
  }

  async findAll() {
    return Requisition.findAll({
      attributes: ['title', 'requisitionID'],
    });
  }

  async insightReportDataFromRequisitionAndApplication(
    businessUnit: string,
    queryType: TypeReportQueryType,
    joiningLocation: string | null,
    minExperience: string | null,
    maxExperience: string | null,
    statuses: string[],
    vertical: string | null,
    isTechnicalHold: boolean,
  ) {
    try {
      const results = await sequelize.query(
        getQueryForReport(
          queryType,
          businessUnit,
          joiningLocation,
          minExperience,
          maxExperience,
          statuses,
          vertical,
          isTechnicalHold,
        ),
        {
          type: QueryTypes.SELECT,
        },
      );
      let technicalHoldResults = [];
      if (isTechnicalHold && queryType === REPORT_TYPE.CURRENT_STATUS) {
        technicalHoldResults = await sequelize.query(
          getQuertyforTechnicalHoldApplications(
            businessUnit,
            vertical,
            isTechnicalHold,
          ),
          {
            type: QueryTypes.SELECT,
          },
        );
        return mergeResults(results, technicalHoldResults, businessUnit);
      }

      return results;
    } catch (error) {
      throw error;
    }
  }

  async closedStatus(
    requisitionID: string,
    status: string,
    email: string,
    terminationReason?: string,
  ): Promise<IRequisition | undefined | string> {
    return Requisition.update(
      {
        requisitionStatus: status,
        terminationReason:
          terminationReason || 'Required number of candidates have joined',
        updatedBy: email,
      },
      { where: { requisitionID } },
    );
  }

  async updateByID(
    requisitionID: string,
    requisitionObject: Record<any, any>,
    email: string,
    transaction: any,
  ): Promise<IRequisition | string> {
    try {
      const existingRequisition: IRequisition | null =
        await Requisition.findOne({
          where: {
            requisitionID: Number(requisitionID),
            isRequisitionDeleted: false,
            // createdBy: email,
          },
        });

      if (!existingRequisition) {
        return Promise.resolve('Requisition with this ID not found');
      }

      Object.keys(requisitionObject).forEach(
        (keys: any) => (existingRequisition[keys] = requisitionObject[keys]),
      );

      // Update the fields based on requisitionObject
      if (requisitionObject.skills) {
        existingRequisition.skills = requisitionObject.skills;
      }

      if (requisitionObject.panelists) {
        existingRequisition.panelists = requisitionObject.panelists;
      }

      if (requisitionObject.interviewRounds) {
        existingRequisition.interviewRounds = requisitionObject.interviewRounds;
      }
      if (requisitionObject.screeners) {
        existingRequisition.screeners = requisitionObject.screeners;
      }
      existingRequisition.updatedBy = email;
      // Save the changes
      await existingRequisition.save({ transaction: transaction });

      return existingRequisition as IRequisition;
    } catch (error) {
      throw { statusCode: 500, message: 'Error updating requisition' };
      // return Promise.resolve('Error updating requisition');
    }
  }

  async updateAllByID(
    requisitionID: number,
    requisitionObject: IRequisition,
    email: string,
    transaction: Transaction,
  ): Promise<IRequisition | string | boolean> {
    const [updatedRowCount, updatedRows] = await Requisition.update(
      { ...requisitionObject, updatedBy: email },
      {
        where: {
          requisitionID,
        },
        transaction,
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }

  //to assign an HR recruiter to a requisition
  async assignHrRecruiter(
    requisitionToUpdate: IRequisition,
    hrRecruiters: string[],
    email: string,
  ): Promise<IRequisition | string | undefined> {
    requisitionToUpdate.hrRecruiters = hrRecruiters;
    requisitionToUpdate.updatedBy = email;
    await (requisitionToUpdate as any).save();

    return requisitionToUpdate as IRequisition;
  }

  async assignHrRecruiterOnApprovingRequisition(
    requisitionToUpdate: IRequisition,
    hrRecruiters: string[],
    email: string,
  ): Promise<IRequisition | string | undefined> {
    if (
      requisitionToUpdate.requisitionStatus === requisitionStatus.REJECTED ||
      requisitionToUpdate.requisitionStatus === requisitionStatus.CLOSED ||
      requisitionToUpdate.requisitionStatus === requisitionStatus.CANCELLED
    ) {
      return Promise.resolve('HR recruiter cannot be assigned');
    }
    requisitionToUpdate.hrRecruiters = hrRecruiters;
    requisitionToUpdate.updatedBy = email;
    await (requisitionToUpdate as any).save();

    return requisitionToUpdate as IRequisition;
  }

  async updateBUOwners(
    businessUnitName: string,
    additionalBUOwner: string,
    transaction: Transaction,
  ): Promise<any> {
    const previousOwner = (await BusinessUnit.findOne({
      where: { businessUnit: businessUnitName },
      transaction,
    })) as IBusinessUnit;
    const updatedOwnerEmails = [
      ...(previousOwner?.email ?? []),
      additionalBUOwner,
    ];
    const uniqueEmails = Array.from(new Set(updatedOwnerEmails));
    const updatedDetails = await BusinessUnit.update(
      { email: uniqueEmails },
      { where: { businessUnit: businessUnitName }, transaction },
    );
  }
  async updateTaHeads(
    businessUnitName: string,
    additionalTaHead: string,
    transaction: Transaction,
  ): Promise<any> {
    const previousOwner = (await BusinessUnit.findOne({
      where: { businessUnit: businessUnitName },
      transaction,
    })) as IBusinessUnit;
    const updatedTaHeadEmails = [
      ...(previousOwner?.taHeads ?? []),
      additionalTaHead,
    ];
    const uniqueEmails = Array.from(new Set(updatedTaHeadEmails));
    const updatedDetails = await BusinessUnit.update(
      { taHeads: uniqueEmails },
      { where: { businessUnit: businessUnitName }, transaction },
    );
  }

  async getEmailAndNameOfBU(
    bu: string,
  ): Promise<UserAttributes | string | any> {
    const data = (await BusinessUnit.findOne({
      where: { businessUnit: bu },
    })) as IBusinessUnit;

    const buOwnerEmails = data.email;
    const userDetails = {
      email: buOwnerEmails ?? [],
      businessUnit: bu,
    };
    return userDetails;
  }

  async getTaHeadEmailAndNameOfBU(
    bu: string,
  ): Promise<UserAttributes | string | any> {
    const data = (await BusinessUnit.findOne({
      where: { businessUnit: bu },
    })) as IBusinessUnit;

    const taHeadsEmail = data.taHeads;
    const userDetails = {
      email: taHeadsEmail ?? [],
      businessUnit: bu,
    };
    return userDetails;
  }

  async getTaHeadEmailAndNameOfBUWithTransaction(
    bu: string,
    transaction: Transaction,
  ): Promise<UserAttributes | string | any> {
    const data = (await BusinessUnit.findOne({
      where: { businessUnit: bu },
      transaction: transaction,
    })) as IBusinessUnit;

    const taHeadsEmail = data.taHeads;
    const userDetails = {
      email: taHeadsEmail ?? [],
      businessUnit: bu,
    };
    return userDetails;
  }
  async getNameAndEmailOfBuOwner(
    bu: string,
  ): Promise<UserAttributes | string | any> {
    const data = (await BusinessUnit.findOne({
      where: { businessUnit: bu },
    })) as IBusinessUnit;

    const buOwnerEmails = data.email;

    const users = await User.findAll({
      where: {
        email: buOwnerEmails,
      },
      attributes: ['name', 'email'],
    });
    // const userDetails = {
    //   email: buOwnerEmails ?? [],
    // };
    return JSON.parse(JSON.stringify(users));
  }

  async getDetailsOfHiringManager(
    email: string,
  ): Promise<UserAttributes | string> {
    const user = (await User.findOne({
      where: {
        email: email,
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

  // Master table table
  async getBusinessUnitEmail(businessUnit: string): Promise<Array<string>> {
    const businessUnitDetails = await BusinessUnit.findOne({
      where: { businessUnit: businessUnit },
    });
    if (businessUnitDetails) {
      return (businessUnitDetails as any).email as string[];
    } else {
      return [] as string[];
    }
  }
  async getBusinessUnitByTaHeads(businessUnit: string): Promise<Array<string>> {
    const businessUnitDetails = await BusinessUnit.findOne({
      where: { businessUnit: businessUnit },
    });

    return JSON.parse(JSON.stringify(businessUnitDetails));
  }
  async getBusinessUnits(email: string) {
    let data = (await BusinessUnit.findAll({
      where: { email: { [Op.contains]: [email] } },
    })) as IBusinessUnit[];
    return data as IBusinessUnit[];
  }
  async getBusinessUnitsForTaHead(email: string) {
    let data = (await BusinessUnit.findAll({
      where: { taHeads: { [Op.contains]: [email] } },
    })) as IBusinessUnit[];
    return data as IBusinessUnit[];
  }
  async getAssignedBusinessUnitsNameForTaHead(email: string) {
    let data = (await BusinessUnit.findAll({
      where: { taHeads: { [Op.contains]: [email] } },
    })) as IBusinessUnit[];
    const buNames = data.map((businessUnitObj) => businessUnitObj.businessUnit);
    return buNames;
  }
  async getAllBusinessUnits() {
    return JSON.parse(JSON.stringify(await BusinessUnit.findAll()));
  }

  async getAllTitles() {
    return (await Title.findAll()) as ITitles[];
  }

  async addTitleFromRequisition(title: string) {
    try {
      return await Title.create({ title });
    } catch (err) {}
  }

  //for reports
  async readAllRequisition() {
    const allRequisitionDetails = await Requisition.findAll({
      where: { isRequisitionDeleted: false },
    });
    return allRequisitionDetails;
  }
  async getNumberOfRequisitionsForHiringManager(email: string) {
    const requisitionCount = await Requisition.count({
      where: {
        hiringManager: email,
        isRequisitionDeleted: false,
      },
    });

    return requisitionCount;
  }
  async getNumberOfRequisitions() {
    const requisitionCount = await Requisition.count({
      where: {
        isRequisitionDeleted: false,
      },
    });

    return requisitionCount;
  }

  async getNumberOfRequisitionsForBusinessUnit(where: any) {
    const requisitionCount = await Requisition.count({
      where: {
        ...where,
      },
    });

    return requisitionCount;
  }
  async getNumberOfRequisitionsForHrRecruiter(where: any) {
    const requisitionCount = await Requisition.count({
      where: {
        ...where,
      },
    });
    return requisitionCount;
  }
  async getRequisitionByBusinessUnits(businessUnit: string) {
    const requisitionDetailsOfBu = await Requisition.findAll({
      where: { businessUnit, isRequisitionDeleted: false },
      // attributes:['requisitionID','title','createdAt','createdBy','requisitionStatus',]fffff
    });
    return requisitionDetailsOfBu;
  }

  async getRequisitionsByRequisitionIDs(requisitionIDs: string[]) {
    const requisitionDetailsOfBu = await Requisition.findAll({
      where: { requisitionID: requisitionIDs, isRequisitionDeleted: false },
      // attributes:['requisitionID','title','createdAt','createdBy','requisitionStatus',]
    });
    return requisitionDetailsOfBu;
  }
  async getRequisitionsByRequisitionIDsWithAttributes(
    requisitionIDs: string[],
    filter: string[],
  ) {
    const requisitionDetailsOfBu = await Requisition.findAll({
      where: { requisitionID: requisitionIDs, isRequisitionDeleted: false },
      attributes: [...filter],
    });
    return requisitionDetailsOfBu;
  }

  async readRequisitionsByEmails(email: string) {
    const requisitionsByEmail = await Requisition.findAll({
      where: {
        [Op.or]: [
          { hiringManager: email },
          { createdBy: email },
          { hrRecruiters: { [Op.contains]: [email] } },
        ],
      },
    });
    return requisitionsByEmail;
  }

  async cancelRequisition(
    requisitionID: string,
    reason: string,
    email: string,
    transaction: any,
  ): Promise<IRequisition | undefined | string> {
    const [affectedRowCount, affectedRows] = await Requisition.update(
      {
        requisitionStatus: 'CANCELLED',
        terminationReason: reason,
        updatedBy: email,
      },
      {
        where: { requisitionID: Number(requisitionID) },
        returning: true,
        transaction: transaction,
      },
    );
    if (affectedRowCount == 0) {
      return Promise.resolve('Unable to cancel requisition');
    }
    return affectedRows;
  }

  async getAllRequisitionsOfBU_OWNER(businessUnits: string[]) {
    const requisitions = await Requisition.findAll({
      where: {
        businessUnit: {
          [Op.in]: businessUnits,
        },
        isRequisitionDeleted: false,
      },
      attributes: ['requisitionID'],
    });

    const requisitionIDs = JSON.parse(JSON.stringify(requisitions));
    return requisitionIDs.map((data: any) => data.requisitionID);
  }

  async getAllRequisitionsOfHiringManager(email: string) {
    const requisitions = await Requisition.findAll({
      where: {
        isRequisitionDeleted: false,
        hiringManager: email,
      },
      attributes: ['requisitionID'],
    });
    const requisitionIDs = JSON.parse(JSON.stringify(requisitions));
    return requisitionIDs.map((data: any) => data.requisitionID);
  }

  async getAllRequisitionsOfHrRecruiter(email: string) {
    const requisitions = await Requisition.findAll({
      where: {
        isRequisitionDeleted: false,
        hrRecruiters: { [Op.contains]: [email] },
      },
      attributes: ['requisitionID'],
    });
    const requisitionIDs = JSON.parse(JSON.stringify(requisitions));
    return requisitionIDs.map((data: any) => data.requisitionID);
  }

  async getNameAndRequisitionID(requisitionIDs: string[]) {
    const requisitions = await Requisition.findAll({
      where: {
        requisitionID: {
          [Op.in]: requisitionIDs,
        },
        isRequisitionDeleted: false,
      },
      attributes: [
        'requisitionID',
        'designation',
        'minExperience',
        'maxExperience',
        'client',
        'project',
        'businessUnit',
        'title',
        'vertical',
        'requisitionStatus',
        'location',
      ],
    });

    const dataToReturn = JSON.parse(JSON.stringify(requisitions));
    // return dataToReturn.map((data:any)=>{data.requisitionID})
    return dataToReturn;
  }
  async getInterviewRoundsByRequisitionID(requisitionID: number) {
    return await Requisition.findOne({
      where: {
        requisitionID,
        isRequisitionDeleted: false,
      },
      attributes: [
        'interviewRounds',
        'client',
        'project',
        'totalToJoin',
        'createdBy',
        'businessUnit',
        'hrRecruiters',
        'title',
        'vertical',
        'location',
      ],
    });
  }
  async getCreationDateByRequisitionID(requisitionID: number) {
    return await Requisition.findOne({
      where: {
        requisitionID,
        isRequisitionDeleted: false,
      },
      attributes: ['createdAt'],
    });
  }
  async updateJoinedApplicationsInRequisition(
    requisitionID: number,
    joinedApplications: number[],
    email: string,
  ) {
    const [updatedRowCount, updatedRows] = await Requisition.update(
      { joinedApplications, updatedBy: email },
      {
        where: {
          requisitionID,
        },
        returning: true, // This ensures that the updated rows are returned
      },
    );
    // return { updatedRowCount, updatedRows };
    return !updatedRows?.[0] ? false : updatedRows[0];
  }
  async getAllPendingRequisitions() {
    return await Requisition.findAll({
      where: {
        requisitionStatus: requisitionStatus?.PENDING,
        isRequisitionDeleted: false,
      },
      attributes: [
        'requisitionID',
        'businessUnit',
        'designation',
        'requisitionStatus',
      ],
    });
  }

  async getAllRequisitionWhereRecruiterIsNotAssigned() {
    return await Requisition.findAll({
      where: {
        isRequisitionDeleted: false,
        requisitionStatus: requisitionStatus.ACTIVE,
        [Op.or]: [
          { hrRecruiters: null }, // Check if hrRecruiters is NULL
          Sequelize.where(
            Sequelize.fn('array_length', Sequelize.col('hrRecruiters'), 1),
            { [Op.eq]: null }, // Check if hrRecruiters is an empty array
          ),
        ],
      },
      attributes: [
        'requisitionID',
        'businessUnit',
        'designation',
        'requisitionStatus',
      ],
    });
  }

  async getRequisitionDetailsOfRequisitions(requisitionIDs: number[]) {
    return await Requisition.findAll({
      where: {
        requisitionID: {
          [Op.in]: requisitionIDs,
        },
        isRequisitionDeleted: false,
        requisitionStatus: requisitionStatus.ACTIVE,
      },
      attributes: [
        'requisitionID',
        'businessUnit',
        'designation',
        'hiringManager',
        'screeners',
        'requisitionStatus',
      ],
    });
  }
  async getEmailAndNameOfBUOwners(businessUnits: string[]) {
    return await BusinessUnit.findAll({
      where: {
        businessUnit: { [Op.in]: businessUnits },
      },
    });
  }

  async getRequisitionGlobalSearch(whereClause: Record<string, any>) {
    return await Requisition.findAll({
      where: {
        [Op.and]: [{ ...whereClause }, { isRequisitionDeleted: false }],
      },
      attributes: [
        'requisitionID',
        'band',
        'grade',
        'title',
        'designation',
        'businessUnit',
        'requisitionStatus',
      ],
    });
  }
  async getAllActiveRequisitions(): Promise<number> {
    return await Requisition.findAll({
      where: {
        isRequisitionDeleted: false,
        requisitionStatus: requisitionStatus.ACTIVE,
      },
      attributes: ['requisitionID'],
      raw: true,
    }).then((results: Array<Record<string, number>>) =>
      results.map((item) => item.requisitionID),
    );
  }

  async offerStatusReportFromRequisitionAndApplication(businessUnit: string) {
    try {
      const results = await sequelize.query(
        getQueryForOfferStatusReport(businessUnit),
        {
          type: QueryTypes.SELECT,
        },
      );

      return results;
    } catch (error) {
      throw error;
    }
  }
  async offerStatusReport(businessUnit: string) {
    try {
      const results = await sequelize.query(
        getQueryForOfferedReportWithStatus(businessUnit),
        {
          type: QueryTypes.SELECT,
        },
      );

      return results;
    } catch (error) {
      throw error;
    }
  }
  async getJoinersReportByMonthAndYear(
    businessUnit: string,
    month: string,
    year: string,
  ) {
    try {
      const results = await sequelize.query(
        getQueryForJoinersReport(businessUnit, month, year),
        {
          type: QueryTypes.SELECT,
        },
      );

      return results;
    } catch (error) {
      throw error;
    }
  }
  async getTaTeamDashboard(
    businessUnit: string | null,
    emailOfSeachedUser: string | null,
    startDate: string | null,
    endDate: string | null,
  ) {
    try {
      const results = await sequelize.query(
        getTaTeamDashboard(
          businessUnit,
          emailOfSeachedUser,
          startDate,
          endDate,
        ),
        {
          type: QueryTypes.SELECT,
        },
      );

      return results;
    } catch (error) {
      throw error;
    }
  }
  async getAllRequisitionsByHiringManager(email: string) {
    return await Requisition.findAll({
      where: {
        hiringManager: email,
        isRequisitionDeleted: false,
      },
      attributes: ['requisitionID'],
    });
  }
  async replaceHiringManagerInRequisitions({
    requisitions,
    email,
    replacementEmail,
    transaction,
  }: {
    requisitions: IRequisition[];
    email: string;
    replacementEmail: string;
    transaction: any;
  }) {
    const requisitionIDs = requisitions.map(
      (requisition) => requisition.requisitionID,
    );
    return await Requisition.update(
      { hiringManager: replacementEmail, updatedBy: email },
      {
        where: {
          requisitionID: { [Op.in]: requisitionIDs },
        },
        transaction,
      },
    );
  }
}

export default RequisitionRepository;
