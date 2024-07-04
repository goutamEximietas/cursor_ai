'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Applications', {
      applicationID: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      requisitionID: {
        type: Sequelize.INTEGER,
      },
      interviewRounds: {
        type: Sequelize.ARRAY(Sequelize.STRING),
      },
      candidateID: {
        type: Sequelize.INTEGER,
      },
      name: {
        type: Sequelize.STRING,
      },
      email: {
        type: Sequelize.STRING,
      },
      phone: {
        type: Sequelize.JSON,
      },
      currentLocation: {
        type: Sequelize.STRING,
      },
      permanentLocation: {
        type: Sequelize.STRING,
      },
      skills: {
        type: Sequelize.ARRAY(Sequelize.STRING),
      },
      currentCTC: {
        type: Sequelize.FLOAT,
      },
      expectedCTC: {
        type: Sequelize.FLOAT,
      },
      noticePeriod: {
        type: Sequelize.DECIMAL,
      },
      experience: {
        type: Sequelize.FLOAT,
      },
      resumeFileKey: {
        type: Sequelize.JSON,
      },
      applicationStatus: {
        type: Sequelize.STRING,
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
    await queryInterface.dropTable('Applications');
  },
};
