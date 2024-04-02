'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Feedbacks', {
      feedbackID: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      interviewID: {
        type: Sequelize.INTEGER
      },
      applicationID: {
        type: Sequelize.INTEGER
      },
      roundName: {
        type: Sequelize.STRING
      },
      roundNumber: {
        type: Sequelize.INTEGER
      },
      feedback: {
        type: Sequelize.JSON
      },
      overallRemarks: {
        type: Sequelize.STRING
      },
      feedbackStatus: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED')
      },
      createdBy: {
        type: Sequelize.STRING
      },
      updatedBy: {
        type: Sequelize.STRING
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Feedbacks');
  }
};