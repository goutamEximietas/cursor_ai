'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface:any, Sequelize:any) {
        // Rename title column to designation
        await queryInterface.renameColumn('JobDetails', 'title', 'designation');
      },

  async down (queryInterface:any, Sequelize:any) {
      // Revert the column rename to title
      await queryInterface.renameColumn('JobDetails', 'designation', 'title');
  }
};
