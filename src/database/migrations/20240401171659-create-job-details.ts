'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('JobDetails', {
      title: {
        type: Sequelize.STRING,
        primaryKey: true,
      },
      band: {
        type: Sequelize.STRING,
      },
      grade: {
        type: Sequelize.STRING,
      },
    });
  },
  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.dropTable('JobDetails');
  },
};
