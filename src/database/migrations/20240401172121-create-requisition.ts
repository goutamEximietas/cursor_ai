'use strict';
/** @type {import('sequelize-cli').Migration} */

// const { approvalStatus,requisitionStatus } =require('../src/utils/constants.utils.js');

// const approvalStatusEnumValues = Object.values(approvalStatus);
// const requisitionStatusEnumValues = Object.values(requisitionStatus);
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Requisitions', {
      requisitionID: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      jobDescriptionFileKey: {
        type: Sequelize.JSON,
      },
      hiringManager: {
        type: Sequelize.STRING,
      },
      band: {
        type: Sequelize.STRING,
      },
      grade: {
        type: Sequelize.STRING,
      },
      title: {
        type: Sequelize.STRING,
      },
      skills: {
        type: Sequelize.ARRAY(Sequelize.STRING),
      },
      businessUnit: {
        type: Sequelize.STRING,
      },
      minExperience: {
        type: Sequelize.INTEGER,
      },
      maxExperience: {
        type: Sequelize.INTEGER,
      },
      panelists: {
        type: Sequelize.ARRAY(Sequelize.STRING),
      },
      interviewRounds: {
        type: Sequelize.ARRAY(Sequelize.STRING),
      },
      location: {
        type: Sequelize.ARRAY(Sequelize.STRING),
      },
      hrRecruiters: {
        type: Sequelize.ARRAY(Sequelize.STRING),
      },
      requisitionStatus: {
        type: Sequelize.ENUM(
          'PENDING',
          'APPROVED',
          'ACTIVE',
          'CLOSED',
          'REJECTED',
        ),
      },
      hrApprovalStatus: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'),
      },
      buApprovalStatus: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'),
      },
      financeApprovalStatus: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'),
      },
      requisitionStory: {
        type: Sequelize.TEXT,
      },
      isRequisitionDeleted: {
        type: Sequelize.BOOLEAN,
      },
      rejectionMessage: {
        type: Sequelize.JSON,
      },
      createdBy: {
        type: Sequelize.STRING,
      },
      updatedBy: {
        type: Sequelize.STRING,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
  },
  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.dropTable('Requisitions');
  },
};
