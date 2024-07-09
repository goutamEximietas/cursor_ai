'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Feedbacks', {
      feedbackID: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      interviewID: {
        type: Sequelize.INTEGER,
      },
      applicationID: {
        type: Sequelize.INTEGER,
      },
      roundName: {
        type: Sequelize.STRING,
      },
      roundNumber: {
        type: Sequelize.INTEGER,
      },
      feedback: {
        type: Sequelize.JSON,
      },
      overallRemarks: {
        type: Sequelize.STRING,
      },
      feedbackStatus: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'),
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
    await queryInterface.dropTable('Feedbacks');
  },
};
